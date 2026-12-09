import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Building2, Calendar, FileText } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { DEPARTMENTS, OFFICIAL_DOCUMENTS } from '../data/documents'
import { DEPARTMENT_ICONS } from '../data/departmentIcons'

/**
 * DocumentsPage (/documents) - Displays all 11 indexed official Tamil Nadu PDFs
 * with department filtering, year badges, file names, and quick chat links.
 */
export default function DocumentsPage() {
  const [selectedDept, setSelectedDept] = useState('all')

  const filteredDocs =
    selectedDept === 'all'
      ? OFFICIAL_DOCUMENTS
      : OFFICIAL_DOCUMENTS.filter((doc) => doc.departmentId === selectedDept)

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-8 max-w-2xl space-y-3"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-medium text-teal-800 dark:border-slate-800 dark:bg-slate-900 dark:text-teal-300">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Indexed Knowledge Base • 11 Official PDFs
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Official Tamil Nadu Documents
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            SchemeSage AI retrieves answers exclusively from these official Citizen Charters and Policy
            Notes. Every citation points to the exact file name and page number.
          </p>
        </motion.div>

        {/* Department Filter Pills */}
        <div
          role="group"
          aria-label="Filter documents by department"
          className="mb-8 flex flex-wrap gap-2"
        >
          <button
            type="button"
            onClick={() => setSelectedDept('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
              selectedDept === 'all'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            All Departments ({OFFICIAL_DOCUMENTS.length})
          </button>

          {DEPARTMENTS.map((dept) => (
            <button
              key={dept.id}
              type="button"
              onClick={() => setSelectedDept(dept.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                selectedDept === dept.id
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {dept.shortName}
            </button>
          ))}
        </div>

        {/* Document Card Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDocs.map((doc, index) => {
            const DeptIcon = DEPARTMENT_ICONS[doc.departmentId] || Building2
            return (
              <motion.article
                key={doc.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.04 }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-teal-700/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500/40"
              >
                <div>
                  {/* Top Metadata Row */}
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
                      <FileText className="h-3.5 w-3.5" />
                      {doc.documentType}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      <Calendar className="h-3 w-3" />
                      {doc.year}
                    </span>
                  </div>

                  {/* Department Name */}
                  <div className="mb-2 flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-teal-700 dark:bg-slate-800 dark:text-teal-400">
                      <DeptIcon className="h-4 w-4" />
                    </div>
                    <h2 className="text-base font-semibold leading-snug text-slate-900 dark:text-white">
                      {doc.department}
                    </h2>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {doc.summary}
                  </p>
                </div>

                {/* File Name & Action Footer */}
                <div className="mt-6 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="rounded-xl bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                    {doc.fileName}
                  </div>

                  <Link
                    to="/chat"
                    state={{ prefillQuestion: doc.sampleQuestion, autoSubmit: true }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-800 focus-visible:outline-none focus-visible:underline dark:text-teal-400 dark:hover:text-teal-300"
                  >
                    Ask about this document
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.article>
            )
          })}
        </div>
      </main>

      <Footer />
    </div>
  )
}
