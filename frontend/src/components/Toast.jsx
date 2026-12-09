import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

const TOAST_STYLES = {
  success: {
    container:
      'border-teal-200 bg-white text-slate-900 dark:border-teal-900/70 dark:bg-slate-900 dark:text-slate-100',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />,
  },
  error: {
    container:
      'border-rose-200 bg-white text-slate-900 dark:border-rose-900/70 dark:bg-slate-900 dark:text-slate-100',
    icon: <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />,
  },
  info: {
    container:
      'border-amber-200 bg-white text-slate-900 dark:border-amber-900/70 dark:bg-slate-900 dark:text-slate-100',
    icon: <Info className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />,
  },
}

/**
 * ToastContainer - Renders floating status notifications for copy, export, and errors.
 *
 * @param {{ toasts: Array<{ id: string, message: string, type?: 'success' | 'error' | 'info' }>, onDismiss: (id: string) => void }} props
 */
export default function ToastContainer({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 bottom-24 z-50 flex flex-col gap-2 sm:right-6 sm:bottom-6"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type || 'success'] || TOAST_STYLES.success
          return (
            <motion.div
              key={toast.id}
              role="status"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-lg ${style.container}`}
            >
              {style.icon}
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
