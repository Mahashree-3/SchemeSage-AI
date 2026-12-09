import html2pdf from 'html2pdf.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import {
  AlertTriangle,
  ArrowDown,
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  Home,
  Landmark,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Square,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { askQuestion } from '../lib/api'
import {
  readStorage,
  readStorageString,
  writeStorage,
  writeStorageString,
} from '../lib/storage'
import { DEPARTMENTS } from '../data/documents'
import { DEPARTMENT_ICONS } from '../data/departmentIcons'
import SourceCard from '../components/SourceCard'
import TypingIndicator from '../components/TypingIndicator'
import Tooltip from '../components/Tooltip'
import ToastContainer from '../components/Toast'

const STORAGE_KEYS = {
  chats: 'schemesage-chats',
  activeChatId: 'schemesage-active-chat',
  language: 'schemesage-language',
}

const LEGACY_STORAGE_KEYS = {
  chats: 'thittam-chats',
  activeChatId: 'thittam-active-chat',
  language: 'thittam-language',
}

// Suggested prompt chips displayed on the empty state
const SUGGESTED_QUESTIONS = [
  {
    text: 'What schemes are available for Adi Dravidar students?',
    language: 'en',
  },
  {
    text: 'What are the services of the Energy Department?',
    language: 'en',
  },
  {
    text: 'ஆதி திராவிடர் நலத்துறை திட்டங்கள் என்ன?',
    language: 'ta',
  },
  {
    text: 'What programmes are covered by Special Programme Implementation?',
    language: 'en',
  },
]

// Helper to create a fresh empty conversation object
function createNewChat() {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'New chat',
    messages: [],
  }
}

/**
 * Groups flat [{ title, page }] citations by document title and sorts unique pages.
 * Example output: [{ title: 'adtw_e_cc_2024_25.pdf', pages: [12, 14] }]
 */
function groupSourcesByDocument(sources) {
  if (!Array.isArray(sources) || sources.length === 0) return []

  const map = new Map()
  for (const src of sources) {
    if (!src?.title) continue
    if (!map.has(src.title)) {
      map.set(src.title, new Set())
    }
    if (typeof src.page === 'number') {
      map.get(src.title).add(src.page)
    }
  }

  return Array.from(map.entries()).map(([title, pageSet]) => ({
    title,
    pages: Array.from(pageSet).sort((a, b) => a - b),
  }))
}

/**
 * Strips light markdown syntax so answers read naturally via text-to-speech.
 */
function stripMarkdownForSpeech(text) {
  return text
    .replace(/[*_`#>]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Formats an entire chat conversation as clean Markdown.
 */
function formatChatAsMarkdown(chat) {
  const lines = [`# ${chat.title}`, '']
  for (const msg of chat.messages) {
    if (msg.role === 'user') {
      lines.push(`**You:**\n${msg.text}`, '')
    } else if (!msg.isError) {
      lines.push(`**SchemeSage AI:**\n${msg.text}`)
      const grouped = groupSourcesByDocument(msg.sources)
      if (grouped.length > 0) {
        const citations = grouped
          .map((g) => `- \`${g.title}\` (${g.pages.length === 1 ? 'page' : 'pages'} ${g.pages.join(', ')})`)
          .join('\n')
        lines.push('', '**Sources:**', citations)
      }
      lines.push('')
    }
  }
  return lines.join('\n')
}

/**
 * Formats an entire chat conversation as plain text for .txt download.
 */
function formatChatAsPlainText(chat) {
  const lines = [`SchemeSage AI — ${chat.title}`, '='.repeat(50), '']
  for (const msg of chat.messages) {
    if (msg.role === 'user') {
      lines.push(`YOU:\n${msg.text}`, '')
    } else if (!msg.isError) {
      lines.push(`SCHEMESAGE AI:\n${stripMarkdownForSpeech(msg.text)}`)
      const grouped = groupSourcesByDocument(msg.sources)
      if (grouped.length > 0) {
        const citations = grouped
          .map((g) => `  * ${g.title} — ${g.pages.length === 1 ? 'page' : 'pages'} ${g.pages.join(', ')}`)
          .join('\n')
        lines.push(`Sources:\n${citations}`)
      }
      lines.push('', '-'.repeat(40), '')
    }
  }
  return lines.join('\n')
}

/**
 * ChatPage (/chat) - Full-featured ChatGPT / Perplexity-style interface with
 * localStorage persistence, rename/delete chats, Web Speech voice input,
 * speechSynthesis "Listen", export/copy markdown, toasts, keyboard shortcuts,
 * offline demo banner, retryable errors, and grouped PDF source pills.
 */
export default function ChatPage() {
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()

  // Load persisted chats safely from localStorage; if arriving with an autoSubmit query
  // and the active chat already has messages, open a fresh empty chat for the new question.
  const [chats, setChats] = useState(() => {
    const saved =
      readStorage(STORAGE_KEYS.chats, null) ?? readStorage(LEGACY_STORAGE_KEYS.chats, null)
    const list = Array.isArray(saved) && saved.length > 0 ? saved : [createNewChat()]
    if (location.state?.autoSubmit && list[0].messages.length > 0) {
      return [createNewChat(), ...list]
    }
    return list
  })

  const [activeChatId, setActiveChatId] = useState(() => {
    const savedId =
      readStorageString(STORAGE_KEYS.activeChatId, '') ||
      readStorageString(LEGACY_STORAGE_KEYS.activeChatId, '')
    if (location.state?.autoSubmit) {
      return ''
    }
    const savedChats =
      readStorage(STORAGE_KEYS.chats, null) ?? readStorage(LEGACY_STORAGE_KEYS.chats, null)
    if (Array.isArray(savedChats) && savedChats.some((c) => c.id === savedId)) {
      return savedId
    }
    return Array.isArray(savedChats) && savedChats.length > 0 ? savedChats[0].id : ''
  })

  // Ensure activeChat always resolves cleanly even on first render
  const activeChat = chats.find((chat) => chat.id === activeChatId) || chats[0]

  // Chat UI state
  const [input, setInput] = useState(() =>
    location.state?.autoSubmit ? '' : location.state?.prefillQuestion || ''
  )
  const [language, setLanguage] = useState(() => {
    if (location.state?.language === 'en' || location.state?.language === 'ta') {
      return location.state.language
    }
    const savedLang =
      readStorageString(STORAGE_KEYS.language, '') ||
      readStorageString(LEGACY_STORAGE_KEYS.language, 'en')
    return savedLang === 'ta' ? 'ta' : 'en'
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [copiedMessageId, setCopiedMessageId] = useState(null)
  const [usingMockData, setUsingMockData] = useState(false)
  const [showScrollBottom, setShowScrollBottom] = useState(false)

  // Sidebar rename & delete confirmation state
  const [editingChatId, setEditingChatId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  // Voice input (SpeechRecognition) & text-to-speech (speechSynthesis) state
  const [isListening, setIsListening] = useState(false)
  const [speakingMessageId, setSpeakingMessageId] = useState(null)

  // Toast notifications
  const [toasts, setToasts] = useState([])

  const scrollContainerRef = useRef(null)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const renameInputRef = useRef(null)
  const recognitionRef = useRef(null)
  const autoSubmittedRef = useRef(false)

  // Browser capability checks
  const SpeechRecognitionAPI =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null
  const speechSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window

  // Persist chats, active chat ID, and language to localStorage safely
  useEffect(() => {
    writeStorage(STORAGE_KEYS.chats, chats)
  }, [chats])

  useEffect(() => {
    if (activeChat?.id) {
      writeStorageString(STORAGE_KEYS.activeChatId, activeChat.id)
    }
  }, [activeChat?.id])

  useEffect(() => {
    writeStorageString(STORAGE_KEYS.language, language)
  }, [language])

  // Show a self-dismissing toast notification
  const showToast = useCallback((message, type = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3200)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Auto-grow textarea height smoothly up to 160px
  const adjustTextareaHeight = useCallback(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [])

  useEffect(() => {
    adjustTextareaHeight()
  }, [input, adjustTextareaHeight])

  // Smooth scroll to the latest message or shimmer loader
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [activeChat?.messages, isLoading, scrollToBottom])

  // Focus inline rename input when editing starts
  useEffect(() => {
    if (editingChatId) {
      renameInputRef.current?.focus()
      renameInputRef.current?.select()
    }
  }, [editingChatId])

  // Cleanup speech recognition & speech synthesis on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort()
      if (speechSynthesisSupported) {
        window.speechSynthesis.cancel()
      }
    }
  }, [speechSynthesisSupported])

  // Track scroll position to toggle the floating "Scroll to bottom" button
  const handleScroll = () => {
    const container = scrollContainerRef.current
    if (!container) return
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight
    setShowScrollBottom(distanceFromBottom > 140)
  }

  /**
   * Starts a brand-new conversation in memory & persists it.
   */
  const handleNewChat = useCallback(() => {
    if (activeChat.messages.length === 0) {
      setIsSidebarOpen(false)
      inputRef.current?.focus()
      return
    }

    const fresh = createNewChat()
    setChats((prev) => [fresh, ...prev])
    setActiveChatId(fresh.id)
    setIsSidebarOpen(false)
    setConfirmDeleteId(null)
    setEditingChatId(null)
    setInput('')
    inputRef.current?.focus()
  }, [activeChat.messages.length])

  // Global keyboard shortcuts: Ctrl+K (new chat), Esc (close sidebar/modals), "/" (focus input)
  useEffect(() => {
    const onGlobalKeyDown = (e) => {
      // Ctrl+K or Cmd+K -> New chat
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        handleNewChat()
        return
      }

      // Esc -> Close mobile sidebar, rename input, or delete confirmation
      if (e.key === 'Escape') {
        if (isSidebarOpen) setIsSidebarOpen(false)
        if (editingChatId) setEditingChatId(null)
        if (confirmDeleteId) setConfirmDeleteId(null)
        return
      }

      // "/" -> Focus composer input when user isn't already typing in an input/textarea
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = document.activeElement?.tagName
        const isTypingField =
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          document.activeElement?.isContentEditable
        if (!isTypingField) {
          e.preventDefault()
          inputRef.current?.focus()
        }
      }
    }

    window.addEventListener('keydown', onGlobalKeyDown)
    return () => window.removeEventListener('keydown', onGlobalKeyDown)
  }, [confirmDeleteId, editingChatId, handleNewChat, isSidebarOpen])

  /**
   * Sends a user question to the backend (or mock fallback) and appends the reply or error bubble.
   */
  const sendMessage = useCallback(
    async (questionText, overrideLang = null) => {
      const trimmed = questionText.trim()
      if (!trimmed || isLoading) return

      const activeLang = overrideLang || language
      if (overrideLang && overrideLang !== language) {
        setLanguage(overrideLang)
      }

      const targetChatId = activeChat.id
      const userMessage = {
        id: `msg-${Date.now()}-user`,
        role: 'user',
        text: trimmed,
      }

      setChats((prev) =>
        prev.map((chat) => {
          if (chat.id !== targetChatId) return chat
          const isFirst = chat.messages.length === 0
          return {
            ...chat,
            title: isFirst ? trimmed.slice(0, 42) + (trimmed.length > 42 ? '...' : '') : chat.title,
            messages: [...chat.messages, userMessage],
          }
        })
      )

      setInput('')
      setIsLoading(true)

      try {
        const result = await askQuestion(trimmed, activeLang)
        // Update offline banner strictly from the latest response
        setUsingMockData(Boolean(result.isMock))

        const assistantMessage = {
          id: `msg-${Date.now()}-assistant`,
          role: 'assistant',
          text: result.answer,
          sources: result.sources || [],
          questionAsked: trimmed,
          feedback: null,
          isError: false,
        }

        setChats((prev) =>
          prev.map((chat) =>
            chat.id === targetChatId
              ? { ...chat, messages: [...chat.messages, assistantMessage] }
              : chat
          )
        )
      } catch (err) {
        const friendlyMsg =
          err?.message || 'Unable to reach the assistant right now. Please try again.'
        showToast('Request failed — you can retry below.', 'error')

        const errorMessage = {
          id: `msg-${Date.now()}-error`,
          role: 'assistant',
          text: friendlyMsg,
          sources: [],
          questionAsked: trimmed,
          feedback: null,
          isError: true,
        }

        setChats((prev) =>
          prev.map((chat) =>
            chat.id === targetChatId
              ? { ...chat, messages: [...chat.messages, errorMessage] }
              : chat
          )
        )
      } finally {
        setIsLoading(false)
      }
    },
    [activeChat.id, isLoading, language, showToast]
  )

  // Auto-submit once when arriving from Landing Hero search, Try Asking cards, or Documents page
  useEffect(() => {
    const prefill = location.state?.prefillQuestion
    if (!prefill) return

    if (location.state?.autoSubmit && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true
      // Ensure we start in a fresh empty chat if current persisted chat already has messages
      const timer = setTimeout(() => {
        sendMessage(prefill, location.state?.language || null)
      }, 60)
      return () => clearTimeout(timer)
    }

    inputRef.current?.focus()
  }, [location.state, sendMessage])

  /**
   * Regenerates or retries an assistant/error message in place.
   */
  const handleRegenerateOrRetry = async (messageId, questionAsked) => {
    if (isLoading || !questionAsked) return

    const targetChatId = activeChat.id
    setIsLoading(true)

    try {
      const result = await askQuestion(questionAsked, language)
      setUsingMockData(Boolean(result.isMock))

      setChats((prev) =>
        prev.map((chat) => {
          if (chat.id !== targetChatId) return chat
          return {
            ...chat,
            messages: chat.messages.map((msg) =>
              msg.id === messageId
                ? {
                    ...msg,
                    text: result.answer,
                    sources: result.sources || [],
                    feedback: null,
                    isError: false,
                  }
                : msg
            ),
          }
        })
      )
    } catch (err) {
      const friendlyMsg =
        err?.message || 'Retry failed. Please check the backend server and try again.'
      showToast('Retry failed. Please try again.', 'error')

      setChats((prev) =>
        prev.map((chat) => {
          if (chat.id !== targetChatId) return chat
          return {
            ...chat,
            messages: chat.messages.map((msg) =>
              msg.id === messageId
                ? {
                    ...msg,
                    text: friendlyMsg,
                    sources: [],
                    isError: true,
                  }
                : msg
            ),
          }
        })
      )
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * Copies an assistant answer to clipboard (plain text or markdown) with toast feedback.
   */
  const handleCopyText = async (messageId, text, asMarkdown = false) => {
    try {
      let content = text
      if (asMarkdown) {
        const targetMsg = activeChat.messages.find((m) => m.id === messageId)
        const grouped = groupSourcesByDocument(targetMsg?.sources || [])
        const sourceLines =
          grouped.length > 0
            ? '\n\n**Sources:**\n' +
              grouped
                .map(
                  (g) =>
                    `- \`${g.title}\` (${g.pages.length === 1 ? 'page' : 'pages'} ${g.pages.join(', ')})`
                )
                .join('\n')
            : ''
        content = `${text}${sourceLines}`
      }

      await navigator.clipboard.writeText(content)
      setCopiedMessageId(messageId)
      setTimeout(() => setCopiedMessageId(null), 1800)
      showToast(asMarkdown ? 'Answer copied as Markdown' : 'Answer copied to clipboard', 'success')
    } catch {
      showToast('Could not access clipboard', 'error')
    }
  }

  /**
   * Copies the entire active chat conversation as Markdown.
   */
  const handleCopyChatAsMarkdown = async () => {
    if (activeChat.messages.length === 0) return
    try {
      const md = formatChatAsMarkdown(activeChat)
      await navigator.clipboard.writeText(md)
      showToast('Full conversation copied as Markdown', 'success')
    } catch {
      showToast('Could not copy conversation to clipboard', 'error')
    }
  }

  /**
   * Exports the active chat conversation as a downloadable .txt file.
   */
  const handleExportChatTxt = () => {
    if (activeChat.messages.length === 0) return
    try {
      const txt = formatChatAsPlainText(activeChat)
      const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const slug = activeChat.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32)
      const link = document.createElement('a')
      link.href = url
      link.download = `schemesage-ai-${slug || 'chat'}.txt`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      showToast('Chat exported as .txt file', 'success')
    } catch {
      showToast('Failed to export chat', 'error')
    }
  }

  /**
   * Toggles thumbs-up or thumbs-down feedback on an assistant answer.
   */
  const handleFeedback = (messageId, value) => {
    const targetChatId = activeChat.id
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== targetChatId) return chat
        return {
          ...chat,
          messages: chat.messages.map((msg) =>
            msg.id === messageId
              ? { ...msg, feedback: msg.feedback === value ? null : value }
              : msg
          ),
        }
      })
    )
  }

  /**
   * Toggles browser Web Speech API microphone dictation (en-IN or ta-IN).
   */
  const handleToggleVoiceInput = () => {
    if (!SpeechRecognitionAPI) return

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    try {
      const recognition = new SpeechRecognitionAPI()
      recognition.lang = language === 'ta' ? 'ta-IN' : 'en-IN'
      recognition.interimResults = true
      recognition.continuous = false

      const initialText = input.trim()

      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((res) => res[0]?.transcript || '')
          .join(' ')
          .trim()
        setInput(initialText ? `${initialText} ${transcript}` : transcript)
      }

      recognition.onerror = (event) => {
        setIsListening(false)
        if (event.error === 'not-allowed') {
          showToast('Microphone permission was denied', 'error')
        } else if (event.error !== 'aborted') {
          showToast('Voice input could not capture audio', 'error')
        }
      }

      recognition.onend = () => {
        setIsListening(false)
      }

      recognitionRef.current = recognition
      recognition.start()
      setIsListening(true)
    } catch {
      setIsListening(false)
      showToast('Voice recognition could not start', 'error')
    }
  }

  /**
   * Speaks or stops reading an assistant answer aloud via browser speechSynthesis.
   */
  const handleToggleListen = (msg) => {
    if (!speechSynthesisSupported) {
      showToast('Text-to-speech is not supported in this browser', 'error')
      return
    }

    if (speakingMessageId === msg.id) {
      window.speechSynthesis.cancel()
      setSpeakingMessageId(null)
      return
    }

    try {
      window.speechSynthesis.cancel()
      const cleanText = stripMarkdownForSpeech(msg.text)
      const utterance = new SpeechSynthesisUtterance(cleanText)
      const isTamilText = /[\u0B80-\u0BFF]/.test(cleanText) || language === 'ta'
      utterance.lang = isTamilText ? 'ta-IN' : 'en-IN'

      utterance.onend = () => setSpeakingMessageId(null)
      utterance.onerror = () => {
        setSpeakingMessageId(null)
        showToast('Could not play audio for this answer', 'error')
      }

      setSpeakingMessageId(msg.id)
      window.speechSynthesis.speak(utterance)
    } catch {
      setSpeakingMessageId(null)
      showToast('Text-to-speech playback failed', 'error')
    }
  }

  /**
   * Saves a renamed chat title from the sidebar.
   */
  const commitRename = (chatId) => {
    const trimmed = editingTitle.trim()
    if (trimmed) {
      setChats((prev) =>
        prev.map((chat) => (chat.id === chatId ? { ...chat, title: trimmed } : chat))
      )
      showToast('Chat renamed', 'success')
    }
    setEditingChatId(null)
  }

  /**
   * Deletes a chat after sidebar confirmation. Ensures at least one chat remains.
   */
  const confirmDeleteChat = (chatId) => {
    setChats((prev) => {
      const remaining = prev.filter((c) => c.id !== chatId)
      if (remaining.length === 0) {
        const fresh = createNewChat()
        setActiveChatId(fresh.id)
        return [fresh]
      }
      if (activeChat.id === chatId) {
        setActiveChatId(remaining[0].id)
      }
      return remaining
    })
    setConfirmDeleteId(null)
    showToast('Chat deleted', 'info')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  // Reusable Sidebar content (rendered inline on desktop, slide-over on mobile)
  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-100/80 dark:bg-slate-900">
      {/* Sidebar Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
            <Landmark className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-400" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-semibold text-slate-900 dark:text-white">
              SchemeSage AI
            </span>
            <span className="block text-[10px] text-slate-500 dark:text-slate-400">
              Your companion for TN services
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setIsSidebarOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 md:hidden dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="p-4">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-all hover:bg-teal-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <Plus className="h-4 w-4" />
          <span>New chat</span>
          <kbd className="ml-auto hidden rounded bg-teal-800/80 px-1.5 py-0.5 font-sans text-[10px] text-teal-100 sm:inline-block">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Chat History List (persisted in localStorage) */}
      <div className="flex-1 overflow-y-auto px-3 py-1">
        <p className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
          Chat history
        </p>
        <div className="space-y-1">
          {chats.map((chat) => {
            const isActive = chat.id === activeChat.id
            const isEditing = editingChatId === chat.id
            const isConfirmingDelete = confirmDeleteId === chat.id

            if (isEditing) {
              return (
                <div
                  key={chat.id}
                  className="flex items-center gap-1.5 rounded-xl bg-white p-1.5 shadow-xs dark:bg-slate-800"
                >
                  <input
                    ref={renameInputRef}
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(chat.id)
                      if (e.key === 'Escape') setEditingChatId(null)
                    }}
                    onBlur={() => commitRename(chat.id)}
                    aria-label="Rename chat title"
                    className="min-w-0 flex-1 rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      commitRename(chat.id)
                    }}
                    aria-label="Save chat title"
                    className="rounded-lg p-1 text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            }

            if (isConfirmingDelete) {
              return (
                <div
                  key={chat.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs dark:border-rose-900/60 dark:bg-rose-950/40"
                >
                  <span className="font-medium text-rose-800 dark:text-rose-200">
                    Delete chat?
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => confirmDeleteChat(chat.id)}
                      aria-label="Confirm delete chat"
                      className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      aria-label="Cancel delete chat"
                      className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )
            }

            return (
              <div
                key={chat.id}
                className={`group flex items-center gap-1 rounded-xl px-2 py-1.5 transition-all ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveChatId(chat.id)
                    setConfirmDeleteId(null)
                    setIsSidebarOpen(false)
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <MessageSquare className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                  <span className={`truncate ${isActive ? 'font-medium' : ''}`}>{chat.title}</span>
                </button>

                {/* Hover / Focus Action Icons: Rename & Delete */}
                <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                  <button
                    type="button"
                    aria-label={`Rename ${chat.title}`}
                    onClick={() => {
                      setConfirmDeleteId(null)
                      setEditingChatId(chat.id)
                      setEditingTitle(chat.title)
                    }}
                    className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${chat.title}`}
                    onClick={() => {
                      setEditingChatId(null)
                      setConfirmDeleteId(chat.id)
                    }}
                    className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-rose-100 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Bottom Navigation Links */}
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="space-y-1">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
          <Link
            to="/documents"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <FileText className="h-4 w-4" />
            Official Documents
          </Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-slate-200 md:block dark:border-slate-800">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs md:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.22 }}
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-slate-200 md:hidden dark:border-slate-800"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Sticky Glass-Effect Header */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/80">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open chat history"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 md:hidden dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-semibold text-teal-700 sm:inline dark:text-teal-400">
                  SchemeSage AI
                </span>
                <span className="hidden text-slate-300 sm:inline dark:text-slate-700">/</span>
                <h1 className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {activeChat.title}
                </h1>
              </div>
              <p className="hidden truncate text-[11px] text-slate-500 md:block dark:text-slate-400">
                Your companion for Tamil Nadu government services
              </p>
            </div>
          </div>

          {/* Right Header Controls: Export .txt, Copy Markdown, Language, Theme */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {activeChat.messages.length > 0 && (
              <>
                <Tooltip label="Copy chat as Markdown">
                  <button
                    type="button"
                    onClick={handleCopyChatAsMarkdown}
                    aria-label="Copy chat as Markdown"
                    className="flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <FileCode2 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                    <span className="hidden lg:inline">Copy MD</span>
                  </button>
                </Tooltip>

                <Tooltip label="Export chat as .txt">
                  <button
                    type="button"
                    onClick={handleExportChatTxt}
                    aria-label="Export chat as text file"
                    className="flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                    <span className="hidden lg:inline">Export</span>
                  </button>
                </Tooltip>
              </>
            )}

            {/* English / Tamil Toggle */}
            <div
              role="group"
              aria-label="Select response language"
              className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`rounded-lg px-2 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 sm:px-2.5 ${
                  language === 'en'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`rounded-lg px-2 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 sm:px-2.5 ${
                  language === 'ta'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                தமிழ்
              </button>
            </div>

            {/* Dark / Light Mode Toggle */}
            <Tooltip label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-all hover:bg-slate-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </Tooltip>
          </div>
        </header>

        {/* Offline Demo Mode Banner (shown ONLY when latest response used mock fallback) */}
        <AnimatePresence>
          {usingMockData && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              role="status"
              className="overflow-hidden border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <div className="mx-auto flex max-w-3xl items-center justify-center gap-2 text-center">
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                <span>
                  <strong>Offline demo mode:</strong> Backend at{' '}
                  <code className="font-mono">localhost:8000</code> is unreachable. Showing sample
                  mock responses until the server reconnects.
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scrollable Message List / Empty State */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 py-6 pb-36 sm:px-6"
        >
          <div className="mx-auto max-w-3xl">
            {activeChat.messages.length === 0 ? (
              /* Empty State: Greeting, Department Cards, Suggested Question Chips */
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="py-6 sm:py-10"
              >
                <div className="text-center">
                  <div className="relative mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-sm">
                    <Landmark className="h-6 w-6" />
                    <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-slate-50 bg-amber-400 dark:border-slate-950" />
                  </div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                    {language === 'ta'
                      ? 'வணக்கம்! தமிழ்நாடு அரசு திட்டங்களைப் பற்றி கேளுங்கள்'
                      : 'Vanakkam! Ask about Tamil Nadu Government Services'}
                  </h2>
                  <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {language === 'ta'
                      ? 'அதிகாரப்பூர்வ குடிமக்கள் சாசனம் மற்றும் கொள்கை விளக்கக் குறிப்புகளிலிருந்து பக்க எண் ஆதாரங்களுடன் பதில்களைப் பெறுங்கள்.'
                      : 'Choose a department below or click a suggested question to search 11 official Citizen Charters and Policy Notes.'}
                  </p>
                </div>

                {/* Department Cards Grid */}
                <div className="mt-8">
                  <p className="mb-3 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Explore by department
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {DEPARTMENTS.map((dept) => {
                      const DeptIcon = DEPARTMENT_ICONS[dept.id] || Landmark
                      return (
                        <button
                          key={dept.id}
                          type="button"
                          onClick={() => sendMessage(dept.sampleQuestion, 'en')}
                          className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-2xs transition-all hover:border-teal-700/40 hover:shadow-sm active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500/40"
                        >
                          <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition-colors group-hover:bg-teal-700 group-hover:text-white dark:bg-teal-950 dark:text-teal-400">
                            <DeptIcon className="h-4 w-4" />
                          </div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {dept.shortName}
                          </span>
                          <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {dept.years}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Suggested Question Chips */}
                <div className="mt-8">
                  <p className="mb-3 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Suggested questions
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED_QUESTIONS.map((chip) => (
                      <button
                        key={chip.text}
                        type="button"
                        onClick={() => sendMessage(chip.text, chip.language)}
                        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-left text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-teal-700/50 hover:bg-teal-50/60 hover:text-teal-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 sm:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-500/50 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                      >
                        {chip.text}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              /* Conversation Messages */
              <div className="space-y-6">
                {activeChat.messages.map((msg) => {
                  const groupedSources = groupSourcesByDocument(msg.sources)

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 12, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.role === 'user' ? (
                        /* User Message Bubble with Avatar */
                        <div className="flex max-w-[88%] items-end gap-2.5 sm:max-w-[78%]">
                          <div className="rounded-2xl rounded-br-sm bg-teal-700 px-4 py-3 text-sm leading-relaxed text-white shadow-sm">
                            {msg.text}
                          </div>
                          <div
                            aria-hidden="true"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <User className="h-4 w-4" />
                          </div>
                        </div>
                      ) : msg.isError ? (
                        /* Friendly Error Bubble with Retry Button */
                        <div className="flex w-full max-w-[96%] items-start gap-3 sm:max-w-[88%]">
                          <div
                            aria-hidden="true"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs"
                          >
                            <AlertTriangle className="h-4 w-4" />
                          </div>
                          <div className="flex-1 rounded-2xl rounded-tl-sm border border-rose-200 bg-rose-50/70 px-5 py-4 text-sm text-rose-900 shadow-xs dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                            <p className="font-semibold">Something went wrong</p>
                            <p className="mt-1 text-xs leading-relaxed text-rose-800 dark:text-rose-300">
                              {msg.text}
                            </p>
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => handleRegenerateOrRetry(msg.id, msg.questionAsked)}
                              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-rose-700 active:scale-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Retry
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Assistant Message Bubble + Bot Avatar + Grouped Source Pills + Action Buttons */
                        <div className="flex w-full max-w-[96%] items-start gap-3 sm:max-w-[88%]">
                          <div
                            aria-hidden="true"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs"
                          >
                            <Landmark className="h-4 w-4" />
                          </div>

                          <div className="min-w-0 flex-1 space-y-3">
                            <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-5 py-4 text-sm leading-relaxed text-slate-800 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                              <ReactMarkdown
                                components={{
                                  ul: ({ children }) => (
                                    <ul className="my-2 list-disc space-y-1.5 pl-5">{children}</ul>
                                  ),
                                  ol: ({ children }) => (
                                    <ol className="my-2 list-decimal space-y-1.5 pl-5">{children}</ol>
                                  ),
                                  strong: ({ children }) => (
                                    <strong className="font-semibold text-slate-900 dark:text-white">
                                      {children}
                                    </strong>
                                  ),
                                  p: ({ children }) => (
                                    <p className="my-2 leading-relaxed first:mt-0 last:mb-0">
                                      {children}
                                    </p>
                                  ),
                                  code: ({ children }) => (
                                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-teal-800 dark:bg-slate-800 dark:text-teal-300">
                                      {children}
                                    </code>
                                  ),
                                }}
                              >
                                {msg.text}
                              </ReactMarkdown>

                              {/* Action Buttons: Copy, Copy MD, Listen, Regenerate, Thumbs Up / Down */}
                              <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
                                <Tooltip label={copiedMessageId === msg.id ? 'Copied!' : 'Copy answer'}>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(msg.id, msg.text, false)}
                                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                  >
                                    {copiedMessageId === msg.id ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                                        <span className="text-teal-700 dark:text-teal-400">
                                          Copied
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>
                                </Tooltip>

                                <Tooltip label="Copy answer as Markdown">
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(msg.id, msg.text, true)}
                                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                  >
                                    <FileCode2 className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">Copy MD</span>
                                  </button>
                                </Tooltip>

                                {speechSynthesisSupported && (
                                  <Tooltip
                                    label={
                                      speakingMessageId === msg.id ? 'Stop listening' : 'Listen aloud'
                                    }
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleToggleListen(msg)}
                                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                                        speakingMessageId === msg.id
                                          ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300'
                                          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                                      }`}
                                    >
                                      {speakingMessageId === msg.id ? (
                                        <>
                                          <Square className="h-3 w-3 fill-current" />
                                          <span>Stop</span>
                                        </>
                                      ) : (
                                        <>
                                          <Volume2 className="h-3.5 w-3.5" />
                                          <span>Listen</span>
                                        </>
                                      )}
                                    </button>
                                  </Tooltip>
                                )}

                                <Tooltip label="Regenerate response">
                                  <button
                                    type="button"
                                    disabled={isLoading}
                                    onClick={() =>
                                      handleRegenerateOrRetry(msg.id, msg.questionAsked)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 active:scale-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">Regenerate</span>
                                  </button>
                                </Tooltip>

                                <div className="ml-auto flex items-center gap-1">
                                  <Tooltip label="Helpful">
                                    <button
                                      type="button"
                                      aria-label="Helpful answer"
                                      aria-pressed={msg.feedback === 'up'}
                                      onClick={() => handleFeedback(msg.id, 'up')}
                                      className={`rounded-lg p-1.5 transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                                        msg.feedback === 'up'
                                          ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-400'
                                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                                      }`}
                                    >
                                      <ThumbsUp className="h-3.5 w-3.5" />
                                    </button>
                                  </Tooltip>
                                  <Tooltip label="Not helpful">
                                    <button
                                      type="button"
                                      aria-label="Unhelpful answer"
                                      aria-pressed={msg.feedback === 'down'}
                                      onClick={() => handleFeedback(msg.id, 'down')}
                                      className={`rounded-lg p-1.5 transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                                        msg.feedback === 'down'
                                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
                                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                                      }`}
                                    >
                                      <ThumbsDown className="h-3.5 w-3.5" />
                                    </button>
                                  </Tooltip>
                                </div>
                              </div>
                            </div>

                            {/* Grouped Compact Pill Source Cards */}
                            {groupedSources.length > 0 && (
                              <div className="space-y-1.5">
                                <p className="px-1 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                                  Sources
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {groupedSources.map((group) => (
                                    <SourceCard
                                      key={`${msg.id}-${group.title}`}
                                      title={group.title}
                                      pages={group.pages}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )
                })}

                {/* Skeleton Loading Shimmer While Waiting */}
                {isLoading && (
                  <div className="flex justify-start">
                    <TypingIndicator language={language} />
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Floating "Scroll to bottom" Button */}
        <AnimatePresence>
          {showScrollBottom && activeChat.messages.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="pointer-events-none absolute right-0 bottom-28 left-0 z-20 flex justify-center"
            >
              <button
                type="button"
                onClick={scrollToBottom}
                aria-label="Scroll to bottom"
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-md backdrop-blur-sm transition-all hover:bg-slate-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ArrowDown className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                Scroll to bottom
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Input Bar with Auto-Growing Textarea & Voice Input */}
        <div className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 bg-gradient-to-t from-slate-50 via-slate-50/90 to-transparent px-4 pt-6 pb-4 sm:px-6 dark:from-slate-950 dark:via-slate-950/90">
          <div className="pointer-events-auto mx-auto max-w-3xl">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendMessage(input)
              }}
              className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-lg shadow-slate-900/5 backdrop-blur-md transition-all focus-within:border-teal-700 focus-within:ring-4 focus-within:ring-teal-700/10 dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-black/40 dark:focus-within:border-teal-500 dark:focus-within:ring-teal-500/15"
            >
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                aria-label="Ask a question"
                placeholder={
                  isListening
                    ? language === 'ta'
                      ? 'பேசுங்கள்... கேட்டுக்கொண்டிருக்கிறது'
                      : 'Listening... speak your question'
                    : language === 'ta'
                      ? 'தமிழ்நாடு அரசு திட்டங்களைப் பற்றி கேள்வி கேளுங்கள்...'
                      : 'Ask a question... (Press / to focus)'
                }
                className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
              />

              {/* Voice Input Button (shown only if browser supports Web Speech API) */}
              {SpeechRecognitionAPI && (
                <Tooltip
                  label={
                    isListening
                      ? 'Stop voice input'
                      : `Voice input (${language === 'ta' ? 'ta-IN' : 'en-IN'})`
                  }
                >
                  <button
                    type="button"
                    onClick={handleToggleVoiceInput}
                    aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                    aria-pressed={isListening}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                      isListening
                        ? 'animate-pulse bg-rose-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                </Tooltip>
              )}

              <Tooltip label="Send message (Enter)">
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  aria-label="Send question"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs transition-all hover:bg-teal-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <Send className="h-4 w-4" />
                </button>
              </Tooltip>
            </form>
            <p className="mt-1.5 text-center text-[11px] text-slate-400 dark:text-slate-500">
              Enter to send • Shift+Enter for newline • Ctrl+K new chat • / to focus
            </p>
          </div>
        </div>
      </div>

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
