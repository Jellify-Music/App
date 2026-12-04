import { Clipboard } from 'nitro-ui-clipboard'
import type { TOptions } from 'i18next'
import Toast from '../components/Toast/toast-ref'
import { captureError, LoggingContext } from './logging'
import { applyHapticFeedback } from './haptics'
import i18n from '../i18n'
import type en from '../i18n/locales/en.json'

type ErrorTitle = keyof (typeof en)['errors']

/**
 * Handles an error the user should know about: logs it, gives error haptic feedback and
 * shows an error toast with the error's message that can be tapped to copy the message to the
 * clipboard.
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

	const errorMessage = error instanceof Error ? error.message : String(error)

	Toast.show({
		text1: i18n.t(`errors.${title}`, values ?? {}),
		text2: errorMessage,
		type: 'error',
		onPress: () => Clipboard.setString(errorMessage),
	})
}
