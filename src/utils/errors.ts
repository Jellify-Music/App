import { Clipboard } from 'nitro-ui-clipboard'
import type { TOptions } from 'i18next'
import { toast } from 'nitro-ui-toasts'
import { TOAST_ICONS } from '../configs/styling/toast-icons'
import { resolveGlyph } from '../theme/icon-glyph'
import { captureError, LoggingContext } from './logging'
import { applyHapticFeedback } from './haptics'
import i18n from '../i18n'
import type en from '../i18n/locales/en.json'

type ErrorTitle = keyof (typeof en)['errors']

/**
 * Handles an error the user should know about: logs it, gives error haptic feedback and
 * shows an error toast with the error's message that can be tapped to copy the message to the
 * clipboard. Copying swaps the toast's icon to a clipboard check.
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

	const errorToast = {
		preset: 'error',
		title: i18n.t(`errors.${title}`, values ?? {}),
		message: errorMessage,
	}
	const onPress = () => {
		Clipboard.setString(errorMessage)
		applyHapticFeedback('info')
		toast.update(id, {
			...errorToast,
			icon: resolveGlyph(TOAST_ICONS.errorCopied),
			onPress,
		})
	}
	const id = toast.show({ ...errorToast, onPress })
}
