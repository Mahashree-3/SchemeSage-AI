import { useContext } from 'react'
import { ThemeContext } from '../context/theme-store'

/**
 * Custom hook to read the current theme ('light' | 'dark') and toggle it.
 */
export function useTheme() {
  return useContext(ThemeContext)
}
