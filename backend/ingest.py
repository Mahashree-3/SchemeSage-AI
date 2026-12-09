"""
ingest.py - PDF Ingestion Pipeline for SchemeSage AI

Reads all official Tamil Nadu government PDFs from backend/data/, splits readable
pages into overlapping word chunks, generates multilingual embeddings using
intfloat/multilingual-e5-base, and stores them in a local ChromaDB database.

Rebuilds the ChromaDB collection from scratch on every run.
"""

from pathlib import Path
import fitz  # PyMuPDF
import chromadb
from sentence_transformers import SentenceTransformer


# Paths relative to this file (works regardless of where the script is called from)
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
CHROMA_DB_DIR = BASE_DIR / "chroma_db"

# Configuration constants
COLLECTION_NAME = "thittam_schemes"
EMBEDDING_MODEL_NAME = "intfloat/multilingual-e5-base"
MIN_PAGE_CHARS = 50
CHUNK_SIZE_WORDS = 300
CHUNK_OVERLAP_WORDS = 50
BATCH_SIZE = 100


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE_WORDS, overlap: int = CHUNK_OVERLAP_WORDS) -> list[str]:
    """Split text into word chunks of roughly `chunk_size` words with `overlap` words."""
    words = text.split()
    if not words:
        return []

    chunks = []
    step = chunk_size - overlap
    for start in range(0, len(words), step):
        end = start + chunk_size
        chunk = " ".join(words[start:end])
        chunks.append(chunk)

        # Stop once we've reached the end of the word list to avoid duplicate trailing fragments
        if end >= len(words):
            break

    return chunks


def extract_chunks_from_pdfs(data_dir: Path) -> tuple[list[str], list[dict], list[str]]:
    """
    Read every PDF in `data_dir` page by page, skip short/unreadable pages,
    and return (documents, metadatas, ids).
    """
    pdf_files = sorted(data_dir.glob("*.pdf"))
    if not pdf_files:
        raise FileNotFoundError(f"No PDF files found in {data_dir}")

    documents: list[str] = []
    metadatas: list[dict] = []
    ids: list[str] = []

    print(f"Found {len(pdf_files)} PDF file(s) in {data_dir}\n")

    for pdf_path in pdf_files:
        unreadable_pages = 0
        file_chunk_count = 0

        # Open the PDF with PyMuPDF
        with fitz.open(pdf_path) as doc:
            total_pages = len(doc)

            for page_index, page in enumerate(doc):
                page_number = page_index + 1  # Use 1-based page numbers for citations
                text = page.get_text("text").strip()

                # Skip scanned/blank pages with too little text
                if len(text) < MIN_PAGE_CHARS:
                    unreadable_pages += 1
                    continue

                page_chunks = chunk_text(text)
                for chunk_index, chunk in enumerate(page_chunks):
                    chunk_id = f"{pdf_path.stem}_p{page_number}_c{chunk_index}"
                    documents.append(chunk)
                    metadatas.append({
                        "source": pdf_path.name,
                        "page": page_number,
                    })
                    ids.append(chunk_id)
                    file_chunk_count += 1

        print(f"Processed {pdf_path.name}: {total_pages} pages -> {file_chunk_count} chunks")
        if unreadable_pages > 0:
            print(
                f"  WARNING: {pdf_path.name} had {unreadable_pages} unreadable/skipped "
                f"page(s) (under {MIN_PAGE_CHARS} characters)."
            )

    return documents, metadatas, ids


def build_vector_store(documents: list[str], metadatas: list[dict], ids: list[str]) -> None:
    """Embed all chunks and save them into a fresh ChromaDB collection (cosine similarity)."""
    if not documents:
        print("\nNo readable chunks found. Vector database was not updated.")
        return

    print(f"\nLoading embedding model: {EMBEDDING_MODEL_NAME} ...")
    model = SentenceTransformer(EMBEDDING_MODEL_NAME)

    # E5 models require the "passage: " prefix for document chunks
    passages_to_embed = [f"passage: {doc}" for doc in documents]
    print(f"Generating embeddings for {len(documents)} chunks...")
    embeddings = model.encode(
        passages_to_embed,
        normalize_embeddings=True,
        show_progress_bar=True,
    )

    # Connect to persistent ChromaDB at backend/chroma_db
    client = chromadb.PersistentClient(path=str(CHROMA_DB_DIR))

    # Rebuild the collection from scratch on every run
    existing_names = [c.name if hasattr(c, "name") else c for c in client.list_collections()]
    if COLLECTION_NAME in existing_names:
        client.delete_collection(name=COLLECTION_NAME)
        print(f"Deleted existing collection '{COLLECTION_NAME}'.")

    collection = client.create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )

    # Insert in batches to stay well within ChromaDB / SQLite limits
    for i in range(0, len(documents), BATCH_SIZE):
        end = i + BATCH_SIZE
        collection.add(
            ids=ids[i:end],
            documents=documents[i:end],
            metadatas=metadatas[i:end],
            embeddings=embeddings[i:end].tolist(),
        )

    print(f"\nDone! Saved {collection.count()} chunks to {CHROMA_DB_DIR}")


def main() -> None:
    if not DATA_DIR.exists():
        raise FileNotFoundError(f"Data directory not found: {DATA_DIR}")

    documents, metadatas, ids = extract_chunks_from_pdfs(DATA_DIR)
    build_vector_store(documents, metadatas, ids)


if __name__ == "__main__":
    main()
