import { describe, expect, it } from 'bun:test'
import { MMKV } from '../../tests/mocks/nitro-mmkv'
import { TrackPlayer } from 'nitro-ui-player'

describe('test setup', () => {
	it('stores values in the nitro-mmkv mock', () => {
		const storage = new MMKV({ id: 'smoke' })
		storage.set('key', 'value')
		expect(new MMKV({ id: 'smoke' }).getString('key')).toBe('value')
	})

	it('loads the nitro-ui-player mock', async () => {
		expect((await TrackPlayer.getState()).currentState).toBe('stopped')
	})
})
