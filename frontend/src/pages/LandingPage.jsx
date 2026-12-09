import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { animate, AnimatePresence, motion, useInView } from 'framer-motion'
import {
  ArrowRight,
  BookOpenCheck,
  ChevronDown,
  FileCheck2,
  HelpCircle,
  Languages,
  MessageSquareText,
  Search,
  Sparkles,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { DEPARTMENTS, STATS_SUMMARY } from '../data/documents'
import { DEPARTMENT_ICONS } from '../data/departmentIcons'

// 6 clickable example prompts shown in the "Try asking" section
const TRY_ASKING_EXAMPLES = [
  {
    question: 'What schemes are available for Adi Dravidar students?',
    department: 'Adi Dravidar & Tribal Welfare',
    language: 'en',
  },
  {
    question: 'What are the services of the Energy Department?',
    department: 'Energy Department',
    language: 'en',
  },
  {
    question: 'ஆதி திராவிடர் நலத்துறை திட்டங்கள் என்ன?',
    department: 'தமிழ் • Welfare Schemes',
    language: 'ta',
  },
  {
    question: 'What programmes are covered by Special Programme Implementation?',
    department: 'Special Programme Implementation',
    language: 'en',
  },
  {
    question: 'What public healthcare services are in the Health Citizen Charter?',
    department: 'Health & Family Welfare',
    language: 'en',
  },
  {
    question: 'மின்சாரத் துறையின் சேவைகள் என்ன?',
    department: 'தமிழ் • Energy Services',
    language: 'ta',
  },
]

// 4 steps for the horizontal "How it works" timeline
const TIMELINE_STEPS = [
  {
    step: '01',
    title: 'Choose your language',
    description: 'Switch effortlessly between English and Tamil (தமிழ்) at any point.',
    icon: Languages,
  },
  {
    step: '02',
    title: 'Ask your question',
    description: 'Type a scheme name, service request, or eligibility question in plain words.',
    icon: MessageSquareText,
  },
  {
    step: '03',
    title: 'Semantic search',
    description: 'Multilingual embeddings scan 772 indexed pages across 11 official PDFs.',
    icon: BookOpenCheck,
  },
  {
    step: '04',
    title: 'Page-cited answer',
    description: 'Get a clear response backed by source pills showing exact file and page.',
    icon: FileCheck2,
  },
]

// 5 Frequently Asked Questions for the FAQ accordion
const FAQ_ITEMS = [
  {
    id: 'faq-sources',
    question: 'Where does SchemeSage AI get its answers?',
    answer:
      'All answers are retrieved strictly from 11 official Tamil Nadu government Citizen Charters and Policy Notes stored in our local vector database—never from unverified websites.',
  },
  {
    id: 'faq-tamil',
    question: 'Can I ask questions and read answers in Tamil?',
    answer:
      'Yes. SchemeSage AI uses multilingual embeddings (intfloat/multilingual-e5-base) and supports both English and Tamil queries. Toggle between English and தமிழ் anytime inside the chat.',
  },
  {
    id: 'faq-verify',
    question: 'How can I verify if an answer is accurate?',
    answer:
      'Every assistant reply includes compact source cards underneath showing the exact PDF filename and page number where the information was found.',
  },
  {
    id: 'faq-not-found',
    question: 'What happens if my question is not in the documents?',
    answer:
      'If retrieved passages fall below our similarity threshold or do not contain the answer, SchemeSage AI explicitly tells you it could not find it in the documents instead of guessing.',
  },
  {
    id: 'faq-conflicts',
    question: 'How are multiple years of the same department charter handled?',
    answer:
      'Each excerpt includes the document year parsed from the filename. When older and newer charters differ, the assistant prioritizes the latest available year.',
  },
]

/**
 * CountUpNumber - Smoothly animates from 0 to `target` when scrolled into view.
 */
function CountUpNumber({ target }) {
  const spanRef = useRef(null)
  const isInView = useInView(spanRef, { once: true, margin: '-40px' })

  useEffect(() => {
    if (!isInView) return
    const controls = animate(0, target, {
      duration: 1.1,
      ease: 'easeOut',
      onUpdate: (latest) => {
        if (spanRef.current) {
          spanRef.current.textContent = Math.round(latest).toLocaleString()
        }
      },
    })
    return () => controls.stop()
  }, [isInView, target])

  return <span ref={spanRef}>0</span>
}

/**
 * LandingPage (/) - Redesigned public entry page for SchemeSage AI.
 */
export default function LandingPage() {
  const navigate = useNavigate()
  const [heroQuery, setHeroQuery] = useState('')
  const [openFaqId, setOpenFaqId] = useState(FAQ_ITEMS[0].id)

  const handleHeroSubmit = (e) => {
    e.preventDefault()
    const trimmed = heroQuery.trim()
    if (!trimmed) {
      navigate('/chat')
      return
    }
    navigate('/chat', {
      state: { prefillQuestion: trimmed, autoSubmit: true },
    })
  }

  const handleAskExample = (question, language = 'en') => {
    navigate('/chat', {
      state: { prefillQuestion: question, language, autoSubmit: true },
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />

      <main className="flex-1">
        {/* 1. HERO SECTION WITH ANIMATED GRADIENT MESH & SEARCH INPUT */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-950">
          {/* Subtle animated background shapes */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <motion.div
              animate={{ x: [0, 24, 0], y: [0, -16, 0], scale: [1, 1.06, 1] }}
              transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-teal-500/12 blur-3xl dark:bg-teal-500/15"
            />
            <motion.div
              animate={{ x: [0, -28, 0], y: [0, 20, 0], scale: [1, 1.08, 1] }}
              transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-12 -right-24 h-96 w-96 rounded-full bg-teal-700/10 blur-3xl dark:bg-teal-400/10"
            />
            <motion.div
              animate={{ x: [0, 16, 0], y: [0, 12, 0] }}
              transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl dark:bg-amber-500/10"
            />
          </div>

          <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="space-y-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50/90 px-4 py-1.5 text-xs font-medium text-teal-800 shadow-2xs dark:border-slate-800 dark:bg-slate-900/90 dark:text-teal-300">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                SchemeSage AI • Your companion for Tamil Nadu government services
              </span>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.15] dark:text-white">
                Ask anything about Tamil Nadu government services
              </h1>

              <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Instant, page-cited answers on scholarships, healthcare, electricity, highways, and
                welfare schemes from official government PDFs.
              </p>

              {/* Prominent Search-Style Input -> Opens /chat with the question */}
              <form
                onSubmit={handleHeroSubmit}
                className="mx-auto mt-8 max-w-2xl"
                role="search"
                aria-label="Ask a question about Tamil Nadu government services"
              >
                <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-900/5 transition-all focus-within:border-teal-700 focus-within:ring-4 focus-within:ring-teal-700/10 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30 dark:focus-within:border-teal-500 dark:focus-within:ring-teal-500/15">
                  <div className="flex flex-1 items-center gap-3 px-3">
                    <Search className="h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" />
                    <input
                      type="text"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder="e.g. What scholarships exist for Adi Dravidar students?"
                      aria-label="Enter your question"
                      className="w-full bg-transparent py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-base dark:text-white dark:placeholder:text-slate-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-all hover:bg-teal-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    Ask SchemeSage AI
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs text-slate-500 dark:text-slate-400">
                <Link
                  to="/documents"
                  className="inline-flex items-center gap-1.5 font-medium text-teal-700 transition-colors hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
                >
                  Browse all 11 indexed PDFs
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 2. ANIMATED STATS STRIP (COUNT-UP) */}
        <section
          aria-label="Knowledge base statistics"
          className="border-b border-slate-200/80 bg-slate-50 dark:border-slate-800/80 dark:bg-slate-900/40"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-10 sm:px-6 md:grid-cols-4 md:gap-6">
            {[
              { label: 'Official PDFs', value: STATS_SUMMARY.documents, suffix: '' },
              { label: 'Departments', value: STATS_SUMMARY.departments, suffix: '' },
              { label: 'Languages (EN / தமிழ்)', value: STATS_SUMMARY.languages, suffix: '' },
              { label: 'Pages Indexed', value: STATS_SUMMARY.pagesIndexed, suffix: '+' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="text-3xl font-bold tracking-tight text-teal-700 sm:text-4xl dark:text-teal-400">
                  <CountUpNumber target={stat.value} />
                  {stat.suffix && <span className="text-amber-600 dark:text-amber-400">{stat.suffix}</span>}
                </div>
                <p className="mt-1.5 text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. "TRY ASKING" SECTION (6 CLICKABLE EXAMPLE CARDS) */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-amber-700 uppercase dark:text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                Try asking
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Popular questions from citizens
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">
              Click any card to open the chatbot and retrieve cited passages right away.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TRY_ASKING_EXAMPLES.map((item, idx) => (
              <motion.button
                key={item.question}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => handleAskExample(item.question, item.language)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-xs transition-all hover:border-teal-700/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500/40"
              >
                <div>
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {item.department}
                  </span>
                  <p className="mt-3 text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                    “{item.question}”
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                  <span>Ask this question</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </motion.button>
            ))}
          </div>
        </section>

        {/* 4. DEPARTMENTS SECTION (ICON PER DEPARTMENT) */}
        <section className="border-y border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-900/50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mb-10 max-w-2xl">
              <span className="text-xs font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-400">
                Coverage
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                8 Tamil Nadu Government Departments
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
                Explore official Citizen Charters and Policy Notes indexed across public welfare,
                infrastructure, and education.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {DEPARTMENTS.map((dept, idx) => {
                const Icon = DEPARTMENT_ICONS[dept.id] || Building2
                return (
                  <motion.div
                    key={dept.id}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-30px' }}
                    transition={{ duration: 0.3, delay: idx * 0.04 }}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition-all hover:border-teal-700/40 hover:bg-white hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500/40"
                  >
                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-400">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                          {dept.years}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {dept.name}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {dept.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAskExample(dept.sampleQuestion, 'en')}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-800 focus-visible:outline-none focus-visible:underline dark:text-teal-400 dark:hover:text-teal-300"
                    >
                      Ask about {dept.shortName}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 5. "HOW IT WORKS" HORIZONTAL TIMELINE WITH SCROLL ANIMATIONS */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-12 text-center">
            <span className="text-xs font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-400">
              Workflow
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              How SchemeSage AI works
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 sm:text-base dark:text-slate-400">
              From your question to a verified citation in four transparent steps.
            </p>
          </div>

          <div className="relative">
            {/* Horizontal connecting line visible on large screens */}
            <div
              aria-hidden="true"
              className="absolute top-10 right-12 left-12 hidden h-0.5 bg-slate-200 lg:block dark:bg-slate-800"
            />

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {TIMELINE_STEPS.map((item, idx) => {
                const Icon = item.icon
                return (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className="relative flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:items-center lg:text-center dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="relative z-10 mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-sm">
                      <Icon className="h-5 w-5" />
                      <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-[10px] font-bold text-slate-950 dark:border-slate-900">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 6. FAQ ACCORDION */}
        <section className="border-t border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-900/40">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mb-10 text-center">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-400">
                <HelpCircle className="h-3.5 w-3.5" />
                FAQ
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Frequently asked questions
              </h2>
            </div>

            <div className="space-y-3">
              {FAQ_ITEMS.map((faq) => {
                const isOpen = openFaqId === faq.id
                const panelId = `${faq.id}-panel`
                return (
                  <div
                    key={faq.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/60 transition-colors dark:border-slate-800 dark:bg-slate-900"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 sm:text-base dark:text-white dark:hover:bg-slate-800/60"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-teal-700 transition-transform duration-200 dark:text-teal-400 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: 'easeInOut' }}
                        >
                          <div className="border-t border-slate-200/70 px-6 py-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                            {faq.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
