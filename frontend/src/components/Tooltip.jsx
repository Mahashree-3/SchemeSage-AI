/**
 * Tooltip - Lightweight accessible hover/focus tooltip for icon buttons.
 *
 * @param {{ label: string, children: React.ReactNode }} props
 */
export default function Tooltip({ label, children }) {
  return (
    <span className="group/tooltip relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition-all duration-150 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100 dark:bg-slate-700"
      >
        {label}
      </span>
    </span>
  )
}
