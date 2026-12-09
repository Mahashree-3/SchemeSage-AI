# SchemeSage AI — Backend

FastAPI + ChromaDB RAG backend for **SchemeSage AI** — *Your companion for Tamil Nadu government services*. Answers questions about Tamil Nadu government Citizen Charters and Policy Notes in English and Tamil.

## Prerequisites (Windows)
- Python 3.10+ installed
- A Google Gemini API key (`GEMINI_API_KEY`)

## Setup & Run Steps (Windows PowerShell)

1. **Navigate to the `backend` folder:**
   ```powershell
   cd c:\Users\MAHASHREE\OneDrive\Desktop\thitam-ai\backend
   ```

2. **Create and activate a Python virtual environment:**
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```
   *(If PowerShell blocks script execution, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use Command Prompt with `venv\Scripts\activate.bat`.)*

3. **Install dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```

4. **Configure your Gemini API key:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Open `.env` and replace `your_gemini_api_key_here` with your real `GEMINI_API_KEY`.

5. **Ingest the PDFs into ChromaDB:**
   ```powershell
   python ingest.py
   ```
   *(Optional) Test vector retrieval without calling Gemini:*
   ```powershell
   python test_search.py "What schemes are available for Adi Dravidar students?"
   ```

6. **Start the FastAPI server:**
   ```powershell
   uvicorn main:app --reload --port 8000
   ```

## API Endpoints

- `GET /health` — Returns `{ "status": "ok" }`
- `POST /ask` — Body: `{ "question": "...", "language": "en" | "ta" }` -> Returns `{ "answer": "...", "sources": [{ "title": "...", "page": 1 }] }`
- `POST /ask/stream` — Same request body, streams tokens and sources via Server-Sent Events (`text/event-stream`)
