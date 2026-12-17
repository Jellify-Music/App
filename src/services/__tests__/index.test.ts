import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { Cast, resetNitroPlayerMock } from '../../../tests/mocks/nitro-ui-player'

mock.module('../player', () => ({ default: mock(() => {}) }))
mock.module('../auto', () => ({ default: mock(() => {}) }))
mock.module('../storage', () => ({ configureDownloadManager: mock(() => {}) }))

const { default: registerServices } = await import('..')

beforeEach(() => {
	resetNitroPlayerMock()
})

describe('registerServices', () => {
	it('registers the Cast URL callback', () => {
		registerServices()

		expect(Cast.onTracksNeedCastUrls).toHaveBeenCalledTimes(1)
	})
})
