import { beforeEach, expect, test } from 'bun:test'
import { TrackPlayer } from 'nitro-ui-player'
import { resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'

beforeEach(resetNitroPlayerMock)

test('nitro-ui-player resolves to the mock', async () => {
	await TrackPlayer.configure({ lookaheadCount: 3 })
	expect(TrackPlayer.configure).toHaveBeenCalledWith({ lookaheadCount: 3 })
	expect((await TrackPlayer.getState()).currentState).toBe('stopped')
})
