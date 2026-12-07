
import os
from pathlib import Path

import chromadb
from dotenv import load_dotenv
from google import genai
from google.genai import types


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BACKEND_DIR = Path(__file__).resolve().parent.parent
CHROMA_DIR = BACKEND_DIR / "storage" / "chroma"

COLLECTION_NAME = "suveetu_knowledge"

EMBEDDING_MODEL = "gemini-embedding-001"
EMBEDDING_DIMENSIONS = 768

DEFAULT_TOP_K = 5

# Initial threshold based on the retrieval tests.
# This is a provisional value, not a universal confidence score.
MIN_SIMILARITY = 0.55

load_dotenv(BACKEND_DIR / ".env")


# --------------------------------------------------
# INITIALIZE CLIENTS
# --------------------------------------------------

def get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is missing from backend/.env"
        )

    return genai.Client(api_key=api_key)


def get_chroma_collection():
    if not CHROMA_DIR.exists():
        raise RuntimeError(
            "ChromaDB storage directory does not exist. "
            "Run the ingestion script first."
        )

    chroma_client = chromadb.PersistentClient(
        path=str(CHROMA_DIR)
    )

    try:
        return chroma_client.get_collection(
            name=COLLECTION_NAME
        )
    except Exception as error:
        raise RuntimeError(
            "Suveetu knowledge collection was not found. "
            "Run the ingestion script first."
        ) from error


# --------------------------------------------------
# GENERATE QUESTION EMBEDDING
# --------------------------------------------------

def generate_query_embedding(question: str) -> list[float]:
    question = question.strip()

    if not question:
        raise ValueError("Question cannot be empty.")

    client = get_gemini_client()

    response = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=question,
        config=types.EmbedContentConfig(
            task_type="RETRIEVAL_QUERY",
            output_dimensionality=EMBEDDING_DIMENSIONS
        )
    )

    if not response.embeddings:
        raise RuntimeError(
            "Gemini did not return a query embedding."
        )

    return response.embeddings[0].values


# --------------------------------------------------
# RETRIEVE AND FILTER KNOWLEDGE
# --------------------------------------------------

def retrieve_relevant_chunks(
    question: str,
    top_k: int = DEFAULT_TOP_K,
    min_similarity: float = MIN_SIMILARITY
) -> list[dict]:

    if not question.strip():
        raise ValueError("Question cannot be empty.")

    if top_k < 1:
        raise ValueError("top_k must be at least 1.")

    if not 0 <= min_similarity <= 1:
        raise ValueError(
            "min_similarity must be between 0 and 1."
        )

    query_embedding = generate_query_embedding(question)
    collection = get_chroma_collection()

    total_chunks = collection.count()

    if total_chunks == 0:
        return []
    
    candidate_k = min(
        max(top_k * 3, 15),
        total_chunks
        )
    
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=candidate_k,
        include=[
            "documents",
            "metadatas",
            "distances"
            ]
            )

    retrieved_chunks = []

    documents = results.get("documents") or [[]]
    metadatas = results.get("metadatas") or [[]]
    distances = results.get("distances") or [[]]

    for document, metadata, distance in zip(
        documents[0],
        metadatas[0],
        distances[0]
    ):
        if document is None or distance is None:
            continue

        metadata = metadata or {}
        similarity = 1 - float(distance)

        # Reject weak matches.
        if similarity < min_similarity:
            continue

        retrieved_chunks.append({
            "content": document,
            "source": metadata.get("source", "unknown"),
            "chunk_index": metadata.get("chunk_index", -1),
            "distance": float(distance),
            "similarity": similarity
        })

    # Remove exact duplicate content.
        unique_chunks = []
        seen_content = set()
        for chunk in retrieved_chunks:
            normalized = " ".join(
                chunk["content"].split()
                ).lower()
            
            if normalized in seen_content:
                continue

            seen_content.add(normalized)
            unique_chunks.append(chunk)
            
        return unique_chunks[:top_k]


# --------------------------------------------------
# FORMAT KNOWLEDGE FOR GEMINI
# --------------------------------------------------

def format_retrieved_context(
    retrieved_chunks: list[dict]
) -> str:

    if not retrieved_chunks:
        return ""

    context_parts = []

    for index, chunk in enumerate(retrieved_chunks, start=1):
        context_parts.append(
            f"""
[Source {index}: {chunk['source']}]

{chunk['content']}
""".strip()
        )

    return "\n\n---\n\n".join(context_parts)


# --------------------------------------------------
# GET SOURCE REFERENCES
# --------------------------------------------------

def get_knowledge_sources(
    retrieved_chunks: list[dict]
) -> list[str]:

    sources = []

    for chunk in retrieved_chunks:
        source = chunk["source"]

        if source not in sources:
            sources.append(source)

    return sources
