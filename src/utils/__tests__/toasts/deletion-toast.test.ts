import { afterEach, describe, expect, it, spyOn } from 'bun:test'
import Toast from '../../../components/Toast/toast-ref'
import { useDeletionToast } from '../../toasts/deletion-toast'

describe('useDeletionToast', () => {
	let show: ReturnType<typeof spyOn>

	afterEach(() => show.mockRestore())

	it('shows a success toast with the freed size', () => {
		show = spyOn(Toast, 'show').mockImplementation(() => {})

		useDeletionToast()('Downloads removed', 1536)

		expect(show).toHaveBeenCalledWith({
			type: 'success',
			text1: 'Downloads removed',
			text2: 'Freed 1.5 KB',
		})
	})
})
