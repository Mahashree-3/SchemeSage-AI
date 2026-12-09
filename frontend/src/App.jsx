import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import LandingPage from './pages/LandingPage'
import ChatPage from './pages/ChatPage'
import DocumentsPage from './pages/DocumentsPage'

/**
 * App.jsx - Root component setting up theme context and client-side routes.
 * Routes:
 *   /          -> LandingPage
 *   /chat      -> ChatPage
 *   /documents -> DocumentsPage
 */
export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
