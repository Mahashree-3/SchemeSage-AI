import { Link } from 'react-router-dom'
import { Landmark, ShieldCheck } from 'lucide-react'

/**
 * Footer - Polished government-service footer with links and verification note.
 */
export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Brand Summary */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
                <Landmark className="h-4 w-4" />
              </div>
              <span className="text-base font-semibold tracking-tight">SchemeSage AI</span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Your companion for Tamil Nadu government services — grounded strictly in official
              Citizen Charters and Policy Notes.
            </p>
          </div>

          {/* Quick Navigation */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  to="/"
                  className="transition-colors hover:text-teal-700 dark:hover:text-teal-400"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/chat"
                  className="transition-colors hover:text-teal-700 dark:hover:text-teal-400"
                >
                  Ask Chatbot
                </Link>
              </li>
              <li>
                <Link
                  to="/documents"
                  className="transition-colors hover:text-teal-700 dark:hover:text-teal-400"
                >
                  Official Documents (11 PDFs)
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Disclaimer */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Verification
            </h3>
            <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
              <span>
                Every response cites exact PDF filenames and page numbers. Confirm final scheme
                deadlines with the respective department office.
              </span>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>SchemeSage AI • Your companion for Tamil Nadu government services</p>
          <p>English &amp; தமிழ் • Grounded Retrieval</p>
        </div>
      </div>
    </footer>
  )
}
