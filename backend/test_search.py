"""
test_search.py - Terminal Retrieval Tester for SchemeSage AI

Takes a user question, embeds it using the E5 "query: " prefix, queries the
local ChromaDB vector store, and prints the top 3 matching chunks along with
their source PDF filename and page number.
"""

import sys
from pathlib import Path
import chromadb
from sentence_transformers import SentenceTransformer


# Paths and settings matching ingest.py
BASE_DIR = Path(__file__).resolve().parent
CHROMA_DB_DIR = BASE_DIR / "chroma_db"
COLLECTION_NAME = "thittam_schemes"
EMBEDDING_MODEL_NAME = "intfloat/multilingual-e5-base"
TOP_K = 3


def search_chunks(question: str, top_k: int = TOP_K) -> None:
    """Embed `question` and print the top `top_k` matching chunks from ChromaDB."""
    if not CHROMA_DB_DIR.exists():
        print(f"ChromaDB folder not found at {CHROMA_DB_DIR}.")
        print("Please run 'python ingest.py' first to build the database.")
        return

    client = chromadb.PersistentClient(path=str(CHROMA_DB_DIR))
    try:
        collection = client.get_collection(name=COLLECTION_NAME)
    except Exception:
        print(f"Collection '{COLLECTION_NAME}' not found. Run 'python ingest.py' first.")
        return

    print(f"Loading embedding model: {EMBEDDING_MODEL_NAME} ...")
    model = SentenceTransformer(EMBEDDING_MODEL_NAME)

    # E5 models require the "query: " prefix for search questions
    query_embedding = model.encode(
        f"query: {question}",
        normalize_embeddings=True,
    ).tolist()

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        include=["documents", "metadatas", "distances"],
    )

    documents = results["documents"][0]
    metadatas = results["metadatas"][0]
    distances = results["distances"][0]

    print(f"\nQuery: {question}")
    print("=" * 70)

    if not documents:
        print("No matching chunks found.")
        return

    for rank, (doc, meta, dist) in enumerate(zip(documents, metadatas, distances), start=1):
        # ChromaDB returns cosine distance (0 = identical, 2 = opposite)
        similarity = 1.0 - dist
        print(f"\n[Result {rank}] Source: {meta['source']} | Page: {meta['page']} | Similarity: {similarity:.4f}")
        print("-" * 70)
        print(doc)

    print("\n" + "=" * 70)


def main() -> None:
    # Accept question from command-line arguments, or ask interactively
    if len(sys.argv) > 1:
        question = " ".join(sys.argv[1:]).strip()
    else:
        question = input("Enter your question: ").strip()

    if not question:
        print("Question cannot be empty.")
        return

    search_chunks(question)


if __name__ == "__main__":
    main()
