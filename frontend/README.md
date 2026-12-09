# SchemeSage AI — Frontend

Web interface for **SchemeSage AI** — *Your companion for Tamil Nadu government services*. A bilingual (English & Tamil) chatbot that answers questions about Tamil Nadu government Citizen Charters and Policy Notes with page-level PDF citations.

## Tech Stack
- Vite + React
- Tailwind CSS
- Framer Motion
- React Router
- Lucide React Icons

## Running on Windows

```powershell
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173` and connects to the FastAPI backend at `http://localhost:8000` (`POST /ask`). If the backend is offline, `src/lib/api.js` automatically falls back to mock data.
