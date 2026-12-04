import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test'
import { Clipboard } from 'nitro-ui-clipboard'
import { Haptics } from '../../configs/haptics.config'
import Toast from '../../components/Toast/toast-ref'
import { LoggingContext } from '../logging'
import { handleError } from '../errors'

describe('handleError', () => {
	const calls: unknown[] = []
	let show: ReturnType<typeof spyOn>
	let copy: ReturnType<typeof spyOn>
	let errorHaptic: ReturnType<typeof spyOn>
	let consoleError: ReturnType<typeof spyOn>

	beforeEach(() => {
		calls.length = 0
		show = spyOn(Toast, 'show').mockImplementation((params) => {
			calls.push(params)
		})
		copy = spyOn(Clipboard, 'setString').mockImplementation(() => {})
		errorHaptic = spyOn(Haptics, 'error').mockImplementation(() => {})
		consoleError = spyOn(console, 'error').mockImplementation(() => {})
	})

	afterEach(() => {
		show.mockRestore()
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
			type: 'error',
			text1: 'Unable to connect to demo.example',
			text2: 'Request failed with status code 401',
		})
	})

	it('uses String(error) for errors that are not Error instances', () => {
		handleError('boom', LoggingContext.Favorites, 'addFavorite')

		expect(calls[0]).toMatchObject({ text1: 'Failed to add favorite', text2: 'boom' })
	})

	it('gives error haptic feedback', () => {
		handleError(new Error('x'), LoggingContext.Favorites, 'addFavorite')

		expect(errorHaptic).toHaveBeenCalledTimes(1)
	})

	it('copies the error message when the toast is pressed', () => {
		handleError(new Error('copy me'), LoggingContext.Favorites, 'addFavorite')

		;(calls[0] as { onPress: () => void }).onPress()

		expect(copy).toHaveBeenCalledWith('copy me')
	})
})
