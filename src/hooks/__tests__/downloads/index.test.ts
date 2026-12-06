import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { DownloadedTrack } from 'nitro-ui-player'

type QueryOptions = {
	queryKey: readonly string[]
	select?: (data: DownloadedTrack[]) => Set<string>
}

const actual = await import('@tanstack/react-query')
let data: DownloadedTrack[] | undefined
let lastOptions: QueryOptions | undefined

mock.module('@tanstack/react-query', () => ({
	...actual,
	useQuery: (options: QueryOptions) => {
		lastOptions = options
		return { data: data && options.select ? options.select(data) : data }
	},
}))

const {
	default: useDownloads,
	useIsDownloaded,
	useAreAllDownloaded,
} = await import('../../downloads')

const download = (id: string) => ({ trackId: id, originalTrack: { id } }) as DownloadedTrack

beforeEach(() => {
	data = [download('a'), download('b')]
	lastOptions = undefined
})

describe('useDownloads', () => {
	test('queries ALL_DOWNLOADS without a select', () => {
		useDownloads()
		expect(lastOptions?.queryKey).toEqual(['ALL_DOWNLOADS'])
		expect(lastOptions?.select).toBeUndefined()
	})
})

describe('useIsDownloaded', () => {
	test('is true for a downloaded id and false otherwise', () => {
		expect(useIsDownloaded('a')).toBe(true)
		expect(useIsDownloaded('z')).toBe(false)
	})

	test('is false for an empty id and while the list is not loaded', () => {
		expect(useIsDownloaded('')).toBe(false)
		expect(useIsDownloaded(undefined)).toBe(false)
		data = undefined
		expect(useIsDownloaded('a')).toBe(false)
	})

	test('keeps the same select function across calls', () => {
		useIsDownloaded('a')
		const first = lastOptions?.select
		useIsDownloaded('b')
		expect(lastOptions?.select).toBe(first)
		expect(first?.(data!)).toEqual(new Set(['a', 'b']))
	})
})

describe('useAreAllDownloaded', () => {
	test('is true when every id is downloaded', () => {
		expect(useAreAllDownloaded(['a', 'b'])).toBe(true)
	})

	test('is false when one id is missing or empty', () => {
		expect(useAreAllDownloaded(['a', 'z'])).toBe(false)
		expect(useAreAllDownloaded(['a', undefined])).toBe(false)
		expect(useAreAllDownloaded(['a', null])).toBe(false)
	})

	test('is true for an empty array, even before the list is loaded', () => {
		expect(useAreAllDownloaded([])).toBe(true)
		data = undefined
		expect(useAreAllDownloaded([])).toBe(true)
		expect(useAreAllDownloaded(['a'])).toBe(false)
	})
})
