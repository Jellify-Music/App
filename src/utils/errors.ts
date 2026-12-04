import type { TOptions } from 'i18next'
import { captureError, LoggingContext } from './logging'
import { applyHapticFeedback } from './haptics'
import i18n from '../i18n'
import type en from '../i18n/locales/en.json'

type ErrorTitle = keyof (typeof en)['errors']

/**
 * Handles an error the user should know about: logs it, gives error haptic feedback and
 * shows the error toast. The toast is wired in with the Foundation toast issue (#55).
 * @param error The error that occurred
 * @param context The {@link LoggingContext} the error occurred in
 * @param title The key of the toast's headline, under `errors` in the locale files
 * @param values Values to interpolate into the title
 * @param message The message to log and report, if it should differ from the English title.
 */
export function handleError(
	error: unknown,
	context: LoggingContext,
	title: ErrorTitle,
	values?: TOptions,
	message: string = i18n.t(`errors.${title}`, { ...values, lng: 'en' }),
) {
	captureError(error, context, message)

	applyHapticFeedback('error')
}
