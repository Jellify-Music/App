import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test'
import { Clipboard } from 'nitro-ui-clipboard'
import { toast } from 'nitro-ui-toasts'
import { Haptics } from '../../configs/haptics.config'
import { TOAST_ICONS } from '../../configs/styling/toast-icons'
import { resolveGlyph } from '../../theme/icon-glyph'
import { LoggingContext } from '../logging'
import { handleError } from '../errors'

describe('handleError', () => {
	const calls: unknown[] = []
	const updates: unknown[] = []
	let show: ReturnType<typeof spyOn>
	let update: ReturnType<typeof spyOn>
	let copy: ReturnType<typeof spyOn>
	let errorHaptic: ReturnType<typeof spyOn>
	let consoleError: ReturnType<typeof spyOn>

	beforeEach(() => {
		calls.length = 0
		updates.length = 0
		show = spyOn(toast, 'show').mockImplementation((options) => {
			calls.push(options)
			return 'toast-1'
		})
		update = spyOn(toast, 'update').mockImplementation((id, options) => {
			updates.push({ id, options })
		})
		copy = spyOn(Clipboard, 'setString').mockImplementation(() => {})
		errorHaptic = spyOn(Haptics, 'error').mockImplementation(() => {})
		consoleError = spyOn(console, 'error').mockImplementation(() => {})
	})

	afterEach(() => {
		show.mockRestore()
		update.mockRestore()
		copy.mockRestore()
		errorHaptic.mockRestore()
		consoleError.mockRestore()
	})

	it('shows an error toast with the translated title and the error message', () => {
		handleError(
			new Error('Request failed with status code 401'),
			LoggingContext.Favorites,
			'connect',
			{
				server: 'demo.example',
			},
		)

		expect(calls).toHaveLength(1)
		expect(calls[0]).toMatchObject({
			preset: 'error',
			title: 'Unable to connect to demo.example',
			message: 'Request failed with status code 401',
		})
	})

	it('uses String(error) for errors that are not Error instances', () => {
		handleError('boom', LoggingContext.Favorites, 'addFavorite')

		expect(calls[0]).toMatchObject({ title: 'Failed to add favorite', message: 'boom' })
	})

	it('gives error haptic feedback', () => {
		handleError(new Error('x'), LoggingContext.Favorites, 'addFavorite')

		expect(errorHaptic).toHaveBeenCalledTimes(1)
	})

	it('copies the error message and swaps the icon when the toast is pressed', () => {
		handleError(new Error('copy me'), LoggingContext.Favorites, 'addFavorite')

		;(calls[0] as { onPress: () => void }).onPress()

		expect(copy).toHaveBeenCalledWith('copy me')
		expect(updates[0]).toMatchObject({
			id: 'toast-1',
			options: { icon: resolveGlyph(TOAST_ICONS.errorCopied) },
		})
	})
})
