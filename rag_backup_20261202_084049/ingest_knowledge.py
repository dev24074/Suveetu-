
import hashlib
import os
import re
from pathlib import Path

import chromadb
from dotenv import load_dotenv
from google import genai
from google.genai import types


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BACKEND_DIR = Path(__file__).resolve().parent.parent
KNOWLEDGE_DIR = BACKEND_DIR / "knowledge_base"
CHROMA_DIR = BACKEND_DIR / "storage" / "chroma"

COLLECTION_NAME = "suveetu_knowledge"
EMBEDDING_MODEL = "gemini-embedding-001"
EMBEDDING_DIMENSIONS = 768

CHUNK_SIZE = 1200
CHUNK_OVERLAP = 200

load_dotenv(BACKEND_DIR / ".env")


# --------------------------------------------------
# INITIALIZE CLIENTS
# --------------------------------------------------

def initialize_clients():
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is missing. Check backend/.env"
        )

    gemini_client = genai.Client(api_key=api_key)

    chroma_client = chromadb.PersistentClient(
        path=str(CHROMA_DIR)
    )

    collection = chroma_client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"}
    )

    return gemini_client, collection


# --------------------------------------------------
# LOAD MARKDOWN DOCUMENTS
# --------------------------------------------------

def load_documents():
    if not KNOWLEDGE_DIR.exists():
        raise FileNotFoundError(
            f"Knowledge directory not found: {KNOWLEDGE_DIR}"
        )

    documents = []

    for file_path in sorted(KNOWLEDGE_DIR.glob("*.md")):
        content = file_path.read_text(
            encoding="utf-8"
        ).strip()

        if not content:
            print(f"Skipping empty file: {file_path.name}")
            continue

        documents.append({
            "source": file_path.name,
            "content": content
        })

    if not documents:
        raise RuntimeError(
            "No non-empty Markdown documents found."
        )

    return documents


# --------------------------------------------------
# SPLIT DOCUMENTS INTO CHUNKS
# --------------------------------------------------


def chunk_document(content):
    """
    Split Markdown documents while preserving section headings
    and their related content.
    """

    lines = content.splitlines()

    sections = []
    current_section = []

    for line in lines:
        stripped = line.strip()

        # Start a new section at a Markdown heading.
        if stripped.startswith("#"):
            if current_section:
                sections.append("\n".join(current_section).strip())

            current_section = [line]
        else:
            current_section.append(line)

    if current_section:
        sections.append("\n".join(current_section).strip())

    chunks = []
    current_chunk = ""

    for section in sections:
        if not section:
            continue

        candidate = (
            f"{current_chunk}\n\n{section}"
            if current_chunk
            else section
        )

        if len(candidate) <= CHUNK_SIZE:
            current_chunk = candidate
            continue

        if current_chunk:
            chunks.append(current_chunk)

        # Keep smaller sections intact.
        if len(section) <= CHUNK_SIZE:
            current_chunk = section
            continue

        # Split oversized sections by paragraphs.
        paragraphs = section.split("\n\n")
        current_chunk = ""

        for paragraph in paragraphs:
            paragraph = paragraph.strip()

            if not paragraph:
                continue

            candidate = (
                f"{current_chunk}\n\n{paragraph}"
                if current_chunk
                else paragraph
            )

            if len(candidate) <= CHUNK_SIZE:
                current_chunk = candidate
            else:
                if current_chunk:
                    chunks.append(current_chunk)

                current_chunk = paragraph

                # Handle exceptionally long paragraphs.
                while len(current_chunk) > CHUNK_SIZE:
                    chunks.append(current_chunk[:CHUNK_SIZE])
                    current_chunk = current_chunk[
                        CHUNK_SIZE - CHUNK_OVERLAP:
                    ]

    if current_chunk:
        chunks.append(current_chunk)

    return chunks



# --------------------------------------------------
# GENERATE GEMINI EMBEDDINGS
# --------------------------------------------------

def generate_embedding(client, text):
    response = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=text,
        config=types.EmbedContentConfig(
            task_type="RETRIEVAL_DOCUMENT",
            output_dimensionality=EMBEDDING_DIMENSIONS
        )
    )

    if not response.embeddings:
        raise RuntimeError(
            "Gemini returned no embedding."
        )

    embedding = response.embeddings[0].values

    if len(embedding) != EMBEDDING_DIMENSIONS:
        raise RuntimeError(
            f"Unexpected embedding dimensions: {len(embedding)}"
        )

    return embedding


# --------------------------------------------------
# PREPARE DOCUMENT CHUNKS BEFORE REPLACING OLD DATA
# --------------------------------------------------

def prepare_document(client, document):
    source = document["source"]
    chunks = chunk_document(document["content"])

    if not chunks:
        raise RuntimeError(
            f"No chunks generated for {source}"
        )

    prepared_records = []

    print(f"\nProcessing: {source}")
    print(f"Chunks created: {len(chunks)}")
    print("Generating embeddings...")

    for index, chunk in enumerate(chunks):
        chunk_id = hashlib.sha256(
            f"{source}:{index}:{chunk}".encode("utf-8")
        ).hexdigest()

        embedding = generate_embedding(client, chunk)

        prepared_records.append({
            "id": chunk_id,
            "content": chunk,
            "embedding": embedding,
            "metadata": {
                "source": source,
                "chunk_index": index
            }
        })

        print(
            f"Prepared chunk {index + 1}/{len(chunks)}"
        )

    return prepared_records


# --------------------------------------------------
# REPLACE DOCUMENT CHUNKS
# --------------------------------------------------

def replace_document_chunks(collection, source, records):
    if not records:
        raise RuntimeError(
            f"Refusing to replace {source} with empty data."
        )

    # Get existing IDs for this document.
    existing = collection.get(
        where={"source": source},
        include=["metadatas"]
    )

    old_ids = set(existing["ids"])
    new_ids = {
        record["id"] for record in records
    }

    # Insert or update new chunks before deleting old ones.
    batch_size = 50

    for start in range(0, len(records), batch_size):
        batch = records[start:start + batch_size]

        collection.upsert(
            ids=[record["id"] for record in batch],
            documents=[
                record["content"] for record in batch
            ],
            embeddings=[
                record["embedding"] for record in batch
            ],
            metadatas=[
                record["metadata"] for record in batch
            ]
        )

    # Delete only chunks that are no longer required.
    obsolete_ids = list(old_ids - new_ids)

    if obsolete_ids:
        collection.delete(ids=obsolete_ids)

    print(
        f"Successfully replaced chunks for {source}"
    )
    print(f"New chunks: {len(new_ids)}")
    print(f"Obsolete chunks removed: {len(obsolete_ids)}")


# --------------------------------------------------
# INGEST DOCUMENTS
# --------------------------------------------------

def ingest_documents(client, collection, documents):
    total_chunks = 0

    for document in documents:
        source = document["source"]

        records = prepare_document(client, document)

        replace_document_chunks(
            collection,
            source,
            records
        )

        total_chunks += len(records)

    return total_chunks


# --------------------------------------------------
# MAIN
# --------------------------------------------------

def main():
    print("Starting Suveetu knowledge ingestion...")

    gemini_client, collection = initialize_clients()

    documents = load_documents()

    print(f"\nDocuments found: {len(documents)}")

    total_chunks = ingest_documents(
        gemini_client,
        collection,
        documents
    )

    print("\n--------------------------------")
    print("KNOWLEDGE INGESTION COMPLETED")
    print("--------------------------------")
    print(f"Documents processed: {len(documents)}")
    print(f"Chunks embedded: {total_chunks}")
    print(f"Total chunks in database: {collection.count()}")
    print(f"ChromaDB location: {CHROMA_DIR}")


if __name__ == "__main__":
    main()
