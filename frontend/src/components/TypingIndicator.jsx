import { motion } from 'framer-motion'
import { Landmark } from 'lucide-react'

/**
 * TypingIndicator - Skeleton shimmer loading card displayed while waiting for the API response.
 */
export default function TypingIndicator({ language = 'en' }) {
  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex w-full max-w-[92%] items-start gap-3 sm:max-w-[82%]"
    >
      {/* Bot Avatar */}
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
        <Landmark className="h-4 w-4" />
      </div>

      {/* Shimmer Skeleton Card */}
      <div className="flex-1 space-y-3 rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {language === 'ta'
              ? 'அரசு ஆவணங்களில் தேடுகிறது...'
              : 'Searching official Tamil Nadu documents...'}
          </span>
        </div>

        <div className="space-y-2">
          <div className="skeleton-shimmer h-3 w-full rounded-full" />
          <div className="skeleton-shimmer h-3 w-11/12 rounded-full" />
          <div className="skeleton-shimmer h-3 w-3/4 rounded-full" />
        </div>
      </div>
    </motion.div>
  )
}
