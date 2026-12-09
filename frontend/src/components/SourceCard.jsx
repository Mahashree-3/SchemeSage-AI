import { FileText } from 'lucide-react'

/**
 * SourceCard - Compact pill-style PDF citation grouped by document filename.
 * Displays e.g. "adtw_e_cc_2024_25.pdf — pages 12, 14".
 *
 * @param {{ title: string, pages?: number[], page?: number }} props
 */
export default function SourceCard({ title, pages, page }) {
  const pageList = Array.isArray(pages) && pages.length > 0 ? pages : page ? [page] : []
  const pageLabel =
    pageList.length === 1 ? `page ${pageList[0]}` : `pages ${pageList.join(', ')}`

  return (
    <div
      title={`${title} — ${pageLabel}`}
      className="inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-2xs transition-colors hover:border-teal-600/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500/40"
    >
      <FileText className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
        {title}
      </span>
      {pageList.length > 0 && (
        <>
          <span className="text-slate-300 dark:text-slate-600">—</span>
          <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            {pageLabel}
          </span>
        </>
      )}
    </div>
  )
}
