import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { DownloadedTrack } from 'nitro-ui-player'
import { DownloadManager } from '../../../../tests/mocks/nitro-ui-player'

type MutationOptions = {
	mutationFn: (variables: never) => Promise<unknown>
	onSuccess?: (data: unknown, variables: string[]) => void
	onError: (error: unknown) => void
}

const actual = await import('@tanstack/react-query')
let options: MutationOptions | undefined
const handleError = mock((..._args: unknown[]) => {})
const downloadItems = mock(async (_items: unknown[]) => {})

mock.module('@tanstack/react-query', () => ({
	...actual,
	useMutation: (given: MutationOptions) => {
		options = given
		return { mutate: 'mutate', mutateAsync: 'mutateAsync', isPending: false, extra: 1 } as never
	},
}))
mock.module('../../../utils/errors', () => ({ handleError }))
mock.module('../../downloads/functions', () => ({ downloadItems }))

const { queryClient } = await import('../../../api/client')
const { default: ALL_DOWNLOADS_KEY } = await import('../../downloads/keys')
const { LoggingContext } = await import('../../../utils/logging')
const { default: useDownloadTracks, useDeleteDownloads } = await import('../../downloads/mutations')

const download = (id: string) => ({ trackId: id, originalTrack: { id } }) as DownloadedTrack
const deleteTrack = DownloadManager.deleteDownloadedTrack as ReturnType<typeof mock>

beforeEach(() => {
	queryClient.clear()
	handleError.mockClear()
	deleteTrack.mockClear()
	options = undefined
})

describe('useDownloadTracks', () => {
	test('downloads items and reports errors as a download failure', () => {
		useDownloadTracks()
		options!.mutationFn(['item'] as never)
		expect(downloadItems.mock.calls.at(-1)).toEqual([['item']])

		const error = new Error('nope')
		options?.onError(error)
		expect(handleError).toHaveBeenCalledWith(error, LoggingContext.Downloads, 'download')
	})
})

describe('useDeleteDownloads', () => {
	test('deletes every id and exposes mutate, mutateAsync and isPending only', async () => {
		const result = useDeleteDownloads() as unknown
		await options?.mutationFn(['a', 'b'] as never)

		expect(deleteTrack.mock.calls.map(([id]) => id)).toEqual(['a', 'b'])
		expect(result).toEqual({ mutate: 'mutate', mutateAsync: 'mutateAsync', isPending: false })
	})

	test('removes the deleted ids from the cached list', () => {
		queryClient.setQueryData(ALL_DOWNLOADS_KEY, [download('a'), download('b'), download('c')])
		useDeleteDownloads()
		options?.onSuccess?.(undefined, ['a', 'c'])

		const cached = queryClient.getQueryData<DownloadedTrack[]>(ALL_DOWNLOADS_KEY)
		expect(cached?.map((d) => d.trackId)).toEqual(['b'])
	})

	test('sets an empty list when nothing is cached', () => {
		useDeleteDownloads()
		options?.onSuccess?.(undefined, ['a'])

		expect(queryClient.getQueryData(ALL_DOWNLOADS_KEY)).toEqual([])
	})

	test('reports errors as a remove failure', () => {
		useDeleteDownloads()
		const error = new Error('nope')
		options?.onError(error)

		expect(handleError).toHaveBeenCalledWith(error, LoggingContext.Downloads, 'removeDownloads')
	})
})
