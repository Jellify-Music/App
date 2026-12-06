import { afterEach, describe, expect, it } from 'bun:test'
import useAddToPlaylistSheetStore, {
	closeAddToPlaylistSheet,
	openAddToPlaylistSheet,
} from '../../add-to-playlist'

afterEach(closeAddToPlaylistSheet)

describe('add to playlist sheet store', () => {
	it('is closed until opened', () => {
		expect(useAddToPlaylistSheetStore.getState().params).toBeUndefined()
	})

	it('opens with its params and closes', () => {
		const source = { Id: 'album' }
		openAddToPlaylistSheet({ tracks: [{ Id: 'track' }], source })
		expect(useAddToPlaylistSheetStore.getState().params).toEqual({
			tracks: [{ Id: 'track' }],
			source,
		})
		closeAddToPlaylistSheet()
		expect(useAddToPlaylistSheetStore.getState().params).toBeUndefined()
	})
})
