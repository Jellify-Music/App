import { afterEach, describe, expect, it, spyOn } from 'bun:test'
import { toast } from 'nitro-ui-toasts'
import { useDeletionToast } from '../../toasts/deletion-toast'

describe('useDeletionToast', () => {
	let show: ReturnType<typeof spyOn>

	afterEach(() => show.mockRestore())

	it('shows a success toast with the freed size', () => {
		show = spyOn(toast, 'show').mockImplementation(() => 'toast-1')

		useDeletionToast()('Downloads removed', 1536)

		expect(show).toHaveBeenCalledWith({
			preset: 'success',
			title: 'Downloads removed',
			message: 'Freed 1.5 KB',
		})
	})
})
