import { describe, expect, it } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getTrackSubtitle, getTrackTextColor } from '../../../../Global/components/Track/utils'

const track: BaseItemDto = {
	Id: 't',
	Album: 'Album',
	ProductionYear: 1999,
	ArtistItems: [{ Name: 'A' }, { Name: 'B' }],
	UserData: { Key: 't', PlayCount: 7 },
}

describe('getTrackSubtitle', () => {
	it('joins artist names', () => {
		expect(getTrackSubtitle(track, {})).toBe('A • B')
	})

	it('shows the album when sorting by album', () => {
		expect(getTrackSubtitle(track, { sortingByAlbum: true })).toBe('Album')
	})

	it('prefixes the year when sorting by released date', () => {
		expect(getTrackSubtitle(track, { sortingByReleasedDate: true })).toBe('1999 • A • B')
	})

	it('prefixes the play count when sorting by play count', () => {
		expect(getTrackSubtitle(track, { sortingByPlayCount: true })).toBe('7 • A • B')
	})

	it('gives album precedence over released date and play count', () => {
		expect(
			getTrackSubtitle(track, {
				sortingByAlbum: true,
				sortingByReleasedDate: true,
				sortingByPlayCount: true,
			}),
		).toBe('Album')
	})

	it('falls back to an empty string', () => {
		expect(getTrackSubtitle({ Id: 'x' }, {})).toBe('')
		expect(getTrackSubtitle({ Id: 'x' }, { sortingByAlbum: true })).toBe('')
	})

	it('keeps upstream undefined prefixes', () => {
		const bare: BaseItemDto = { Id: 'x', ArtistItems: [{ Name: 'A' }] }
		expect(getTrackSubtitle(bare, { sortingByReleasedDate: true })).toBe('undefined • A')
		expect(getTrackSubtitle(bare, { sortingByPlayCount: true })).toBe('undefined • A')
	})
})

describe('getTrackTextColor', () => {
	it('uses primary for the playing track, even offline', () => {
		expect(getTrackTextColor({ isPlaying: true, isOffline: true, isDownloaded: false })).toBe(
			'primary',
		)
	})

	it('uses neutral for offline tracks that are not downloaded', () => {
		expect(getTrackTextColor({ isPlaying: false, isOffline: true, isDownloaded: false })).toBe(
			'neutral',
		)
	})

	it('uses the default colour otherwise', () => {
		expect(
			getTrackTextColor({ isPlaying: false, isOffline: true, isDownloaded: true }),
		).toBeUndefined()
		expect(
			getTrackTextColor({ isPlaying: false, isOffline: false, isDownloaded: false }),
		).toBeUndefined()
	})
})
