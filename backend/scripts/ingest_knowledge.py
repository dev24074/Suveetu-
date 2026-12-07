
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
    Split Markdown into heading-aware chunks.

    Features:
    - Preserves Markdown heading hierarchy.
    - Keeps section content associated with its heading.
    - Applies approximately 200 characters of overlap.
    - Never exceeds the configured chunk size.
    - Splits at word boundaries.
    """

    heading_pattern = re.compile(
        r"^(#{1,6})\s+(.+?)\s*$"
    )

    sections = []
    heading_stack = []
    current_lines = []

    # ----------------------------------------------
    # SAVE CURRENT SECTION
    # ----------------------------------------------

    def save_section():

        body = "\n".join(current_lines).strip()

        if body:

            heading_path = " > ".join(
                item["title"]
                for item in heading_stack
            )

            sections.append({
                "heading": heading_path or "General",
                "body": body
            })

    # ----------------------------------------------
    # PARSE MARKDOWN HEADINGS
    # ----------------------------------------------

    for line in content.splitlines():

        match = heading_pattern.match(line.strip())

        if match:

            save_section()

            level = len(match.group(1))
            title = match.group(2).strip()

            heading_stack[:] = [
                item
                for item in heading_stack
                if item["level"] < level
            ]

            heading_stack.append({
                "level": level,
                "title": title
            })

            current_lines = []

        else:
            current_lines.append(line)

    save_section()

    # ----------------------------------------------
    # CREATE CHUNKS
    # ----------------------------------------------

    chunks = []

    for section in sections:

        heading = section["heading"]
        body = section["body"]

        heading_prefix = heading + "\n\n"

        available_size = (
            CHUNK_SIZE - len(heading_prefix)
        )

        if available_size <= CHUNK_OVERLAP:
            raise ValueError(
                f"Heading too long to create chunks: {heading}"
            )

        start = 0

        while start < len(body):

            # Determine maximum chunk ending position.
            end = min(
                start + available_size,
                len(body)
            )

            # Prefer splitting at a word boundary.
            if end < len(body):

                split_at = body.rfind(
                    " ",
                    start,
                    end
                )

                if split_at > start:
                    end = split_at

            chunk_body = body[start:end].strip()

            if not chunk_body:
                raise RuntimeError(
                    f"Empty chunk generated for: {heading}"
                )

            chunk_content = (
                heading_prefix + chunk_body
            )

            # Validate final chunk size.
            if len(chunk_content) > CHUNK_SIZE:
                raise RuntimeError(
                    f"Chunk exceeds limit: {heading}"
                )

            chunks.append({
                "content": chunk_content,
                "section_heading": heading
            })

            # Stop after processing the final part.
            if end >= len(body):
                break

            # Apply overlap before starting next chunk.
            next_start = max(
                start + 1,
                end - CHUNK_OVERLAP
            )

            # Move to a word boundary.
            while (
                next_start < end
                and not body[next_start].isspace()
            ):
                next_start += 1

            # Skip whitespace at the new starting position.
            while (
                next_start < len(body)
                and body[next_start].isspace()
            ):
                next_start += 1

            if next_start <= start:
                raise RuntimeError(
                    "Chunking failed to make progress."
                )

            start = next_start

    if not chunks:
        raise RuntimeError(
            "Chunking produced no results."
        )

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
# PREPARE DOCUMENT CHUNKS
# --------------------------------------------------

def prepare_document(client, document):

    source = document["source"]

    chunks = chunk_document(
        document["content"]
    )

    if not chunks:
        raise RuntimeError(
            f"No chunks generated for {source}"
        )

    prepared_records = []

    print(f"\nProcessing: {source}")
    print(f"Chunks created: {len(chunks)}")
    print("Generating embeddings...")

    for index, chunk_data in enumerate(chunks):

        chunk = chunk_data["content"]

        section_heading = chunk_data[
            "section_heading"
        ]

        chunk_id = hashlib.sha256(
            f"{source}:{index}:{chunk}".encode("utf-8")
        ).hexdigest()

        embedding = generate_embedding(
            client,
            chunk
        )

        prepared_records.append({
            "id": chunk_id,
            "content": chunk,
            "embedding": embedding,
            "metadata": {
                "source": source,
                "chunk_index": index,
                "section_heading": section_heading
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
        record["id"]
        for record in records
    }

    # Insert or update new chunks before deleting old ones.
    batch_size = 50

    for start in range(0, len(records), batch_size):

        batch = records[start:start + batch_size]

        collection.upsert(
            ids=[
                record["id"]
                for record in batch
            ],
            documents=[
                record["content"]
                for record in batch
            ],
            embeddings=[
                record["embedding"]
                for record in batch
            ],
            metadatas=[
                record["metadata"]
                for record in batch
            ]
        )

    # Delete only obsolete chunks.
    obsolete_ids = list(
        old_ids - new_ids
    )

    if obsolete_ids:
        collection.delete(
            ids=obsolete_ids
        )

    print(
        f"Successfully replaced chunks for {source}"
    )

    print(f"New chunks: {len(new_ids)}")

    print(
        f"Obsolete chunks removed: {len(obsolete_ids)}"
    )


# --------------------------------------------------
# INGEST DOCUMENTS
# --------------------------------------------------

def ingest_documents(client, collection, documents):

    total_chunks = 0

    for document in documents:

        source = document["source"]

        records = prepare_document(
            client,
            document
        )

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

    print(
        f"\nDocuments found: {len(documents)}"
    )

    total_chunks = ingest_documents(
        gemini_client,
        collection,
        documents
    )

    print("\n--------------------------------")
    print("KNOWLEDGE INGESTION COMPLETED")
    print("--------------------------------")

    print(
        f"Documents processed: {len(documents)}"
    )

    print(
        f"Chunks embedded: {total_chunks}"
    )

    print(
        f"Total chunks in database: {collection.count()}"
    )

    print(
        f"ChromaDB location: {CHROMA_DIR}"
    )


if __name__ == "__main__":
    main()
