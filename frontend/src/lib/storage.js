/**
 * storage.js - Safe localStorage wrappers wrapped in try/catch.
 * Prevents crashes in private browsing modes, restricted iframes, or corrupted JSON.
 */

/**
 * Reads and JSON-parses a value from localStorage, returning `fallback` on failure.
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
export function readStorage(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback
    }
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

/**
 * Serializes and saves a value to localStorage safely.
 * @param {string} key
 * @param {unknown} value
 */
export function writeStorage(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return
    }
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore quota or privacy-mode storage errors silently
  }
}

/**
 * Reads a plain string preference from localStorage safely.
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
export function readStorageString(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback
    }
    return window.localStorage.getItem(key) || fallback
  } catch {
    return fallback
  }
}

/**
 * Writes a plain string preference to localStorage safely.
 * @param {string} key
 * @param {string} value
 */
export function writeStorageString(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return
    }
    window.localStorage.setItem(key, value)
  } catch {
    // Ignore storage errors silently
  }
}
