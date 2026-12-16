import { beforeEach, describe, expect, mock, test } from 'bun:test'

const values = new Map<string, boolean>()
const markFavoriteItem = mock(async (..._args: unknown[]) => ({}))
const unmarkFavoriteItem = mock(async (..._args: unknown[]) => ({}))
let queueState: { queue: { id: string }[]; currentIndex: number | undefined }

mock.module('nitro-mmkv', () => ({
	MMKV: class {
		set = (key: string, value: boolean) => values.set(key, value)
		getBoolean = (key: string) => values.get(key)
		remove = (key: string) => values.delete(key)
		clearAll = () => values.clear()
	},
}))

mock.module('../../../../../stores/player/queue', () => ({
	usePlayerQueueStore: { getState: () => queueState },
}))

mock.module('../../../../../utils/logging', () => ({
	captureError: () => {},
}))

mock.module('../../../../../stores/auth/utils', () => ({
	getApi: () => ({}),
}))

mock.module('@jellyfin/sdk/lib/utils/api/user-data-api', () => ({
	getUserDataApi: () => ({ markFavoriteItem, unmarkFavoriteItem }),
}))

const { clearHeldFavorites, holdFavoriteIfPlaying, restoreHeldFavorite } =
	await import('../../../../mutations/favorite/utils/now-playing-guard')

beforeEach(() => {
	values.clear()
	markFavoriteItem.mockClear()
	unmarkFavoriteItem.mockClear()
	queueState = { queue: [{ id: 'playing' }, { id: 'next' }], currentIndex: 0 }
})

describe('now playing favorite guard', () => {
	test('sends a favorite made on the playing track again after each report', async () => {
		holdFavoriteIfPlaying('playing', true)

		await restoreHeldFavorite('playing')
		await restoreHeldFavorite('playing')

		expect(markFavoriteItem).toHaveBeenCalledTimes(2)
		expect(markFavoriteItem).toHaveBeenCalledWith({ itemId: 'playing' })
	})

	test('sends an unfavorite again too', async () => {
		holdFavoriteIfPlaying('playing', false)

		await restoreHeldFavorite('playing')

		expect(unmarkFavoriteItem).toHaveBeenCalledWith({ itemId: 'playing' })
		expect(markFavoriteItem).not.toHaveBeenCalled()
	})

	test('ignores tracks that are not playing', async () => {
		holdFavoriteIfPlaying('next', true)

		await restoreHeldFavorite('next')

		expect(markFavoriteItem).not.toHaveBeenCalled()
	})

	test('lets go of the favorite after the stopped report', async () => {
		holdFavoriteIfPlaying('playing', true)

		await restoreHeldFavorite('playing', true)
		await restoreHeldFavorite('playing')

		expect(markFavoriteItem).toHaveBeenCalledTimes(1)
		expect(values.size).toBe(0)
	})

	test('keeps the latest change for the playing track', async () => {
		holdFavoriteIfPlaying('playing', true)
		holdFavoriteIfPlaying('playing', false)

		await restoreHeldFavorite('playing')

		expect(unmarkFavoriteItem).toHaveBeenCalledTimes(1)
		expect(markFavoriteItem).not.toHaveBeenCalled()
	})

	test('drops every held favorite on sign out', async () => {
		holdFavoriteIfPlaying('playing', true)

		clearHeldFavorites()
		await restoreHeldFavorite('playing')

		expect(markFavoriteItem).not.toHaveBeenCalled()
	})
})
