import { afterEach, describe, expect, it } from 'bun:test'
import useContextSheetStore, { closeContextSheet, openContextSheet } from '../../context'

afterEach(closeContextSheet)

describe('context sheet store', () => {
	it('is closed until opened', () => {
		expect(useContextSheetStore.getState().context).toBeUndefined()
	})

	it('opens with its params and closes', () => {
		const playlist = { Id: 'playlist' }
		openContextSheet({ item: { Id: 'track' }, playlist })
		expect(useContextSheetStore.getState().context).toEqual({
			item: { Id: 'track' },
			playlist,
		})
		closeContextSheet()
		expect(useContextSheetStore.getState().context).toBeUndefined()
	})
})
