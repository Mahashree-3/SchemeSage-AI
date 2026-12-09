"""
main.py - FastAPI Backend for SchemeSage AI

Provides RAG endpoints over Tamil Nadu government Citizen Charter and Policy Note
PDFs stored in ChromaDB, powered by intfloat/multilingual-e5-base embeddings and
Google Gemini (gemini-2.5-flash) via the google-genai SDK.
"""

from contextlib import asynccontextmanager
import json
import os
from pathlib import Path
import re
from typing import Literal

import chromadb
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from sentence_transformers import SentenceTransformer


# Resolve paths relative to backend/ so the server works from any working directory
BASE_DIR = Path(__file__).resolve().parent
CHROMA_DB_DIR = BASE_DIR / "chroma_db"

# Load environment variables from backend/.env
load_dotenv(BASE_DIR / ".env")

# Model and retrieval configuration
EMBEDDING_MODEL_NAME = "intfloat/multilingual-e5-base"
GEMINI_MODEL_NAME = "gemini-3.5-flash-lite"
PREFERRED_COLLECTION_NAME = "schemes"
FALLBACK_COLLECTION_NAME = "thittam_schemes"  # Collection name used by ingest.py
TOP_K = 10
MIN_CHUNK_WORDS = 60
SIMILARITY_THRESHOLD = 0.75

# Messages returned without calling Gemini when retrieval confidence is too low
NOT_FOUND_MESSAGES = {
    "en": "I could not find this in the documents.",
    "ta": "இந்தக் கேள்விக்கான தகவலை ஆவணங்களில் என்னால் கண்டறிய முடியவில்லை.",
}

# Shared app state loaded once during startup
app_state: dict = {}


class AskRequest(BaseModel):
    """Request body schema for POST /ask and POST /ask/stream."""

    question: str = Field(..., min_length=1, description="User question in English or Tamil")
    language: Literal["en", "ta"] = Field(
        default="en",
        description="Output language ('en' for English, 'ta' for Tamil)",
    )


class SourceItem(BaseModel):
    """Citation metadata returned for each unique document page used."""

    title: str
    page: int


class AskResponse(BaseModel):
    """Response body schema for POST /ask."""

    answer: str
    sources: list[SourceItem]


def load_chroma_collection(client: chromadb.PersistentClient):
    """
    Open the ChromaDB collection once at startup.
    Checks 'schemes' first, and falls back to 'thittam_schemes' created by ingest.py.
    """
    existing = [c.name if hasattr(c, "name") else c for c in client.list_collections()]
    if PREFERRED_COLLECTION_NAME in existing:
        return client.get_collection(name=PREFERRED_COLLECTION_NAME)
    if FALLBACK_COLLECTION_NAME in existing:
        return client.get_collection(name=FALLBACK_COLLECTION_NAME)

    raise RuntimeError(
        f"No ChromaDB collection ('{PREFERRED_COLLECTION_NAME}' or '{FALLBACK_COLLECTION_NAME}') "
        f"found in {CHROMA_DB_DIR}. Run 'python ingest.py' first."
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the embedding model, ChromaDB collection, and Gemini client once at startup."""
    if not CHROMA_DB_DIR.exists():
        raise RuntimeError(
            f"ChromaDB directory not found at {CHROMA_DB_DIR}. Run 'python ingest.py' first."
        )

    print(f"Loading embedding model: {EMBEDDING_MODEL_NAME} ...")
    app_state["embed_model"] = SentenceTransformer(EMBEDDING_MODEL_NAME)

    print(f"Connecting to ChromaDB at {CHROMA_DB_DIR} ...")
    chroma_client = chromadb.PersistentClient(path=str(CHROMA_DB_DIR))
    collection = load_chroma_collection(chroma_client)
    app_state["collection"] = collection
    print(f"Loaded collection '{collection.name}' ({collection.count()} chunks).")

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    app_state["gemini_client"] = genai.Client(api_key=api_key) if api_key else None

    yield

    # Clean up resources on shutdown
    app_state.clear()


app = FastAPI(
    title="SchemeSage AI Backend",
    description="Your companion for Tamil Nadu government services — RAG API for Citizen Charters and Policy Notes",
    version="1.0.0",
    lifespan=lifespan,
)

# Allow requests from the React/Vite (5173) and CRA/Next (3000) frontends
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def parse_year_from_filename(filename: str) -> str:
    """
    Extract the fiscal/document year from filenames like:
      adtw_e_cc_2024_25.pdf -> '2024-25'
      energy_e_cc_2020_21.pdf -> '2020-21'
    """
    match_span = re.search(r"(\d{4})[_-](\d{2})", filename)
    if match_span:
        return f"{match_span.group(1)}-{match_span.group(2)}"

    match_single = re.search(r"(\d{4})", filename)
    if match_single:
        return match_single.group(1)

    return "Unknown"


def retrieve_chunks(question: str) -> tuple[list[dict], float]:
    """
    Embed the question with the E5 'query: ' prefix, fetch top 4 chunks from ChromaDB,
    and filter out chunks shorter than 60 words.
    Returns (filtered_chunks, top_similarity).
    """
    embed_model: SentenceTransformer = app_state["embed_model"]
    collection = app_state["collection"]

    query_embedding = embed_model.encode(
        f"query: {question}",
        normalize_embeddings=True,
    ).tolist()

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=TOP_K,
        include=["documents", "metadatas", "distances"],
    )

    documents = results["documents"][0] if results["documents"] else []
    metadatas = results["metadatas"][0] if results["metadatas"] else []
    distances = results["distances"][0] if results["distances"] else []

    valid_chunks: list[dict] = []
    for doc, meta, dist in zip(documents, metadatas, distances):
        # Ignore short chunks (under 60 words), such as headers or table fragments
        if len(doc.split()) < MIN_CHUNK_WORDS:
            continue

        similarity = 1.0 - float(dist)
        source_file = meta.get("source", "unknown.pdf")
        valid_chunks.append(
            {
                "text": doc,
                "source": source_file,
                "page": int(meta.get("page", 1)),
                "year": parse_year_from_filename(source_file),
                "similarity": similarity,
            }
        )

    if not valid_chunks:
        return [], 0.0

    top_similarity = max(chunk["similarity"] for chunk in valid_chunks)
    valid_chunks = valid_chunks[:6]   # send at most 6 chunks to Gemini
    return valid_chunks, top_similarity


def deduplicate_sources(chunks: list[dict]) -> list[SourceItem]:
    """Return unique {title, page} citations in retrieval order."""
    seen: set[tuple[str, int]] = set()
    sources: list[SourceItem] = []

    for chunk in chunks:
        key = (chunk["source"], chunk["page"])
        if key not in seen:
            seen.add(key)
            sources.append(SourceItem(title=chunk["source"], page=chunk["page"]))

    return sources


def build_prompt_and_instruction(
    question: str, language: Literal["en", "ta"], chunks: list[dict]
) -> tuple[str, str]:
    """Format the retrieved context (including parsed document year) and system instruction."""
    context_blocks = []
    for idx, chunk in enumerate(chunks, start=1):
        context_blocks.append(
            f"[Excerpt {idx} | File: {chunk['source']} | Year: {chunk['year']} | Page: {chunk['page']}]\n"
            f"{chunk['text']}"
        )

    context_text = "\n\n".join(
    f"[Source: {c['source']} | Year: {c['year']} | Page: {c['page']}]\n{c['text']}"
    for c in chunks
)
    system_instruction = (
        "You are SchemeSage AI, an assistant that answers questions about Tamil Nadu "
        "government schemes using ONLY the context provided below. "
        "Each context chunk is labelled with its source document and year.\n\n"
        "RULES:\n"
        "1. Answer ONLY from the context. If the answer is not in the context, say "
        "you could not find it in the documents. Never use outside knowledge.\n"
        "2. If the context mentions multiple related schemes (for example a Central "
        "Government scheme and a State scheme), mention ALL of them briefly, with "
        "their eligibility conditions and the document year.\n"
        "3. If different years give conflicting information, prefer the latest year "
        "and mention the difference.\n"
        "4. Write the answer as short, simple bullet points.\n"
        "5. If language is ta, write the whole answer in Tamil.\n"
        "6. End the answer with a line: Source year: <year(s) used>"
        "7. Reply with exactly the single word NOT_FOUND ONLY when the question is "
        "clearly unrelated to Tamil Nadu government departments, schemes or services "
        "(for example cooking, sports or general knowledge). If the question is related "
        "to the documents even partially, answer with whatever the context says. "
        "Never reply NOT_FOUND to a related question.\n"
        "8. The context is in English. If the question is in Tamil, read the English "
        "context and write the answer in Tamil."
    )
    user_prompt = (
        f"Target language: {language}\n\n"
        f"Context:\n{context_text}\n\n"
        f"Question: {question}"
    )

    return system_instruction, user_prompt


def get_gemini_client() -> genai.Client:
    """Return the pre-initialized Gemini client, or raise 500 if GEMINI_API_KEY is missing."""
    client = app_state.get("gemini_client")
    if client is None:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is missing. Add it to backend/.env and restart the server.",
        )
    return client


@app.get("/health")
def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}


@app.post("/ask", response_model=AskResponse)
def ask(request: AskRequest) -> AskResponse:
    """Retrieve relevant chunks and generate a cited answer using Gemini 2.5 Flash."""
    question = request.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    chunks, top_similarity = retrieve_chunks(question)

    # Skip the LLM if no valid chunk passes the 0.75 cosine similarity threshold
    if not chunks or top_similarity < SIMILARITY_THRESHOLD:
        return AskResponse(
            answer=NOT_FOUND_MESSAGES[request.language],
            sources=[],
        )

    client = get_gemini_client()
    system_instruction, user_prompt = build_prompt_and_instruction(
        question, request.language, chunks
    )

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL_NAME,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.2,
            ),
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Gemini API error: {exc}") from exc

    
    answer_text = (response.text or "").strip()

    # Gemini replies NOT_FOUND when the question is unrelated to the documents
    if not answer_text or "NOT_FOUND" in answer_text:
        return AskResponse(
            answer=NOT_FOUND_MESSAGES[request.language],
            sources=[],
        )

    return AskResponse(
        answer=answer_text,
        sources=deduplicate_sources(chunks[:4]),
    )


@app.post("/ask/stream")
def ask_stream(request: AskRequest) -> StreamingResponse:
    """Stream the generated answer token-by-token via Server-Sent Events (SSE)."""
    question = request.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    chunks, top_similarity = retrieve_chunks(question)

    def sse_event(payload: dict) -> str:
        return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"

    # If confidence is below threshold, stream the fallback answer immediately
    if not chunks or top_similarity < SIMILARITY_THRESHOLD:
        def not_found_generator():
            yield sse_event({"type": "token", "content": NOT_FOUND_MESSAGES[request.language]})
            yield sse_event({"type": "sources", "sources": []})
            yield sse_event({"type": "done"})

        return StreamingResponse(
            not_found_generator(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
        )

    client = get_gemini_client()
    system_instruction, user_prompt = build_prompt_and_instruction(
        question, request.language, chunks
    )
    sources = [s.model_dump() for s in deduplicate_sources(chunks)]

    def event_generator():
        try:
            stream = client.models.generate_content_stream(
                model=GEMINI_MODEL_NAME,
                contents=user_prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.2,
                ),
            )
            for chunk in stream:
                text = getattr(chunk, "text", None)
                if text:
                    yield sse_event({"type": "token", "content": text})

            yield sse_event({"type": "sources", "sources": sources})
            yield sse_event({"type": "done"})
        except Exception as exc:
            yield sse_event({"type": "error", "message": f"Gemini API error: {exc}"})

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )
