import { describe, expect, it } from 'bun:test'
import type { DownloadedTrack } from 'nitro-ui-player'
import { computeSuggestions, computeSummary } from '../../Storage'

const DAY = 24 * 60 * 60 * 1000
const MIB = 1024 * 1024
const NOW = Date.UTC(2026, 11, 1)

const download = (
	trackId: string,
	fileSize: number | undefined,
	downloadedAt: number = NOW,
): DownloadedTrack => ({ trackId, fileSize, downloadedAt }) as DownloadedTrack

const storageInfo = {
	totalDownloadedSize: 0,
	trackCount: 0,
	playlistCount: 0,
	availableSpace: 600,
	totalSpace: 1000,
}

describe('computeSummary', () => {
	it('is undefined until downloads and storage info both exist', () => {
		expect(computeSummary(undefined, storageInfo)).toBeUndefined()
		expect(computeSummary([], null)).toBeUndefined()
		expect(computeSummary([], undefined)).toBeUndefined()
	})

	it('sums file sizes, treating a missing size as 0', () => {
		expect(
			computeSummary(
				[download('a', 100), download('b', undefined), download('c', 50)],
				storageInfo,
			),
		).toEqual({
			totalSpace: 1000,
			freeSpace: 600,
			usedByDownloads: 150,
			usedPercentage: 0.15,
			downloadCount: 3,
			audioBytes: 150,
		})
	})

	it('reports 0 percent when the total space is 0', () => {
		expect(
			computeSummary([download('a', 100)], { ...storageInfo, totalSpace: 0 })?.usedPercentage,
		).toBe(0)
	})
})

describe('computeSuggestions', () => {
	it('is empty without downloads', () => {
		expect(computeSuggestions(undefined, NOW)).toEqual([])
		expect(computeSuggestions([], NOW)).toEqual([])
	})

	it('suggests tracks saved more than 30 days ago', () => {
		const suggestions = computeSuggestions(
			[
				download('old', 10, NOW - 31 * DAY),
				download('edge', 20, NOW - 30 * DAY),
				download('new', 30, NOW - DAY),
				download('bad', 40, Number.NaN),
			],
			NOW,
		)
		expect(suggestions).toEqual([
			{
				id: 'stale-downloads',
				title: 'Unused in 30+ days',
				description: 'Remove tracks you have not touched recently.',
				itemIds: ['old'],
				freedBytes: 10,
				count: 1,
			},
		])
	})

	it('suggests tracks larger than 50 MiB', () => {
		const suggestions = computeSuggestions(
			[
				download('big', 60 * MIB),
				download('exact', 50 * MIB),
				download('small', MIB),
				download('unknown', undefined),
			],
			NOW,
		)
		expect(suggestions).toEqual([
			{
				id: 'large-downloads',
				title: 'Large files',
				description: 'High bitrate albums occupying the most space.',
				itemIds: ['big'],
				freedBytes: 60 * MIB,
				count: 1,
			},
		])
	})

	it('lists stale suggestions before large ones', () => {
		const suggestions = computeSuggestions(
			[download('both', 80 * MIB, NOW - 60 * DAY), download('fresh', 1, NOW)],
			NOW,
		)
		expect(suggestions.map((s) => s.id)).toEqual(['stale-downloads', 'large-downloads'])
		expect(suggestions[0]?.itemIds).toEqual(['both'])
		expect(suggestions[1]?.freedBytes).toBe(80 * MIB)
	})
})
