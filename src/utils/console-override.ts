/**
 * Global Console Override for Production Builds
 *
 * This utility disables ALL console methods in production builds by replacing them with no-op functions.
 * In development, console methods work normally.
 *
 * Usage: Import this file early in your app's entry point (src/index.tsx)
 *
 * Benefits:
 * - No need to modify existing console.log statements throughout the codebase
 * - Catches all console usage (log, warn, error, info, debug, etc.)
 * - Reduces bundle size and improves performance in production
 * - Prevents sensitive debug information from appearing in production
 */

import { IS_MAESTRO_BUILD } from '../configs/config'

const noop = () => {}

/**
 * Initialize console override
 * Disables all console methods in production builds (__DEV__ = false)
 * Preserves console methods in development builds (__DEV__ = true)
 */
export const initializeConsoleOverride = () => {
	if (!__DEV__) {
		console.log = noop
		// Maestro builds keep warnings and errors so JS failures reach logcat in CI
		if (!IS_MAESTRO_BUILD) {
			console.warn = noop
			console.error = noop
		}
		console.info = noop
		console.debug = noop
		console.trace = noop
		console.table = noop
		console.group = noop
		console.groupCollapsed = noop
		console.groupEnd = noop
	}
}

initializeConsoleOverride()
