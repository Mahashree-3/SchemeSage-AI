import { useEffect, useState } from 'react'
import { ThemeContext } from './theme-store'
import { readStorageString, writeStorageString } from '../lib/storage'

/**
 * ThemeProvider - Manages light / dark mode across the entire application.
 * Safely persists user preference to localStorage and toggles the "dark" class on <html>.
 */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved =
      readStorageString('schemesage-theme', '') || readStorageString('thittam-theme', 'light')
    return saved === 'dark' ? 'dark' : 'light'
  })

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    writeStorageString('schemesage-theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
