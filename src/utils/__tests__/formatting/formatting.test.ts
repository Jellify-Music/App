import { afterEach, describe, expect, it, spyOn } from 'bun:test'
import { BaseItemKind, ImageType } from '@jellyfin/sdk/lib/generated-client/models'
import {
	formatArtistItemsNames,
	formatArtistName,
	formatArtistNames,
} from '../../formatting/artist-names'
import { formatBytes } from '../../formatting/bytes'
import { pickFirstGenre } from '../../formatting/genres'
import { getItemName } from '../../formatting/item-names'
import formatTrackName from '../../formatting/track-names'
import { getBlurhashFromDto } from '../../parsing/blurhash'
import {
	ItemIdKeyExtractor,
	ItemKeyExtractor,
	LyricKeyExtractor,
} from '../../parsing/key-extractor'
import { sleepify } from '../../sleep'
import {
	calculateRunTimeFromSeconds,
	calculateRunTimeFromTicks,
} from '../../../components/Global/utils/time-codes'
import {
	convertRunTimeTicksToSeconds,
	convertSecondsToRunTimeTicks,
} from '../../mapping/ticks-to-seconds'

describe('run times', () => {
	it.each([
		[0, '0:00'],
		[5, '0:05'],
		[65, '1:05'],
		[600, '10:00'],
		[3661, '01:01:01'],
		[36000, '10:00:00'],
	])('%d seconds -> %s', (seconds, expected) => {
		expect(calculateRunTimeFromSeconds(seconds)).toBe(expected)
	})

	it('converts ticks with ceil', () => {
		expect(calculateRunTimeFromTicks(5_000_000)).toBe('0:01')
		expect(calculateRunTimeFromTicks(1_000_000)).toBe('0:01')
		expect(calculateRunTimeFromTicks(36_610_000_000)).toBe('01:01:01')
	})

	it('converts ticks and seconds', () => {
		expect(convertSecondsToRunTimeTicks(0)).toBe(0)
		expect(convertSecondsToRunTimeTicks(1)).toBe(10000000)
		expect(convertSecondsToRunTimeTicks(60)).toBe(600000000)
		expect(convertSecondsToRunTimeTicks(3661)).toBe(36610000000)
		expect(convertSecondsToRunTimeTicks(1.5)).toBe(15000000)
		expect(convertSecondsToRunTimeTicks(86400)).toBe(864000000000)
		expect(convertRunTimeTicksToSeconds(0)).toBe(0)
		expect(convertRunTimeTicksToSeconds(10000000)).toBe(1)
		expect(convertRunTimeTicksToSeconds(600000000)).toBe(60)
		expect(convertRunTimeTicksToSeconds(36610000000)).toBe(3661)
		expect(convertRunTimeTicksToSeconds(5000000)).toBe(1)
		expect(convertRunTimeTicksToSeconds(864000000000)).toBe(86400)
		for (const s of [0, 1, 10, 60, 180, 300, 3600, 7200]) {
			expect(convertRunTimeTicksToSeconds(convertSecondsToRunTimeTicks(s))).toBe(s)
		}
	})
})

describe('artist names', () => {
	it('formatArtistName', () => {
		expect(formatArtistName(undefined)).toBe('Unknown Artist')
		expect(formatArtistName(null, '2020')).toBe('2020 • Unknown Artist')
		expect(formatArtistName('', '2020')).toBe('2020 • Unknown Artist')
		expect(formatArtistName('Kim Petras')).toBe('Kim Petras')
		expect(formatArtistName('Kim Petras', '2023')).toBe('2023 • Kim Petras')
	})

	it('formatArtistItemsNames', () => {
		expect(formatArtistItemsNames(undefined)).toBe('Unknown Artist')
		expect(formatArtistItemsNames([], '2020')).toBe('2020 • Unknown Artist')
		expect(formatArtistItemsNames([{ Name: 'A' }, { Name: 'B' }])).toBe('A • B')
		expect(formatArtistItemsNames([{ Name: 'A' }, { Name: 'B' }], '2020')).toBe('2020 • A • B')
		expect(formatArtistItemsNames([{ Name: 'A' }, {}])).toBe('A • ')
	})

	it('formatArtistNames', () => {
		expect(formatArtistNames(null)).toBe('Unknown Artist')
		expect(formatArtistNames([])).toBe('Unknown Artist')
		expect(formatArtistNames(['A', 'B'])).toBe('A • B')
		expect(formatArtistNames(['A', ''])).toBe('A • Unknown Artist')
	})
})

describe('track and item names', () => {
	afterEach(() => {
		spyOn(console, 'debug').mockRestore()
	})

	it('formatTrackName', () => {
		expect(formatTrackName({ Name: 'N', OriginalTitle: 'O' })).toBe('N')
		expect(formatTrackName({ OriginalTitle: 'O' })).toBe('O')
		expect(formatTrackName({})).toBe('Untitled Track')
	})

	it('getItemName', () => {
		const debug = spyOn(console, 'debug').mockImplementation(() => {})
		const item = { Type: BaseItemKind.MusicAlbum }
		expect(getItemName(item)).toBe('Unknown Album')
		expect(debug).toHaveBeenCalledWith(item)
		expect(getItemName({ Type: BaseItemKind.Audio })).toBe('Untitled Track')
		expect(getItemName({ Type: BaseItemKind.Audio, OriginalTitle: 'O' })).toBe('O')
		expect(getItemName({ Type: BaseItemKind.MusicAlbum, Name: 'Alb' })).toBe('Alb')
		expect(getItemName({ Type: BaseItemKind.MusicAlbum, OriginalTitle: 'Orig' })).toBe('Orig')
		expect(getItemName({ Type: BaseItemKind.MusicArtist })).toBe('Unknown Artist')
		expect(getItemName({ Type: BaseItemKind.Playlist })).toBe('Unknown Playlist')
		expect(getItemName({ Type: BaseItemKind.Genre })).toBe('Unknown Genre')
		expect(getItemName({ Type: BaseItemKind.MusicGenre })).toBe('Unknown Genre')
		expect(getItemName({ Type: BaseItemKind.MusicVideo })).toBe('Unknown Music Video')
		expect(getItemName({ Type: BaseItemKind.Movie })).toBe('Unknown Item')
		expect(getItemName({})).toBe('Unknown Item')
	})
})

describe('genres', () => {
	it('pickFirstGenre', () => {
		expect(pickFirstGenre(undefined)).toBe('')
		expect(pickFirstGenre(null)).toBe('')
		expect(pickFirstGenre([])).toBe('')
		expect(pickFirstGenre(['Dance'])).toBe('Dance')
		expect(pickFirstGenre(['Pop;Dance', 'Rock'])).toBe('Pop')
	})
})

describe('formatBytes', () => {
	it.each([
		[0, '0 B'],
		[-5, '0 B'],
		[NaN, '0 B'],
		[Infinity, '0 B'],
		[512, '512 B'],
		[1536, '1.5 KB'],
		[10240, '10 KB'],
		[1048576, '1.0 MB'],
		[1073741824, '1.0 GB'],
		[1024 ** 5, '1024 TB'],
	])('%d -> %s', (bytes, expected) => {
		expect(formatBytes(bytes)).toBe(expected)
	})

	it('honours decimals', () => {
		expect(formatBytes(1536, 0)).toBe('2 KB')
		expect(formatBytes(1536, 2)).toBe('1.50 KB')
	})
})

describe('parsing', () => {
	it('getBlurhashFromDto', () => {
		expect(getBlurhashFromDto({})).toBe('')
		expect(getBlurhashFromDto({ ImageBlurHashes: {} })).toBe('')
		expect(getBlurhashFromDto({ ImageBlurHashes: { Primary: {} } })).toBe('')
		expect(getBlurhashFromDto({ ImageBlurHashes: { Primary: { tag: 'hash' } } })).toBe('hash')
		expect(
			getBlurhashFromDto(
				{ ImageBlurHashes: { Primary: { tag: 'hash' } } },
				ImageType.Backdrop,
			),
		).toBe('')
		expect(
			getBlurhashFromDto({ ImageBlurHashes: { Backdrop: { t: 'b' } } }, ImageType.Backdrop),
		).toBe('b')
	})

	it('key extractors', () => {
		expect(ItemKeyExtractor({ Id: 'abc' }, 2)).toBe('abc-2')
		expect(ItemKeyExtractor('x', 1)).toMatch(/^.+-1$/)
		expect(ItemIdKeyExtractor({ Id: 'abc' })).toBe('abc')
		expect(ItemIdKeyExtractor('x')).toBe('x')
		expect(ItemIdKeyExtractor(7)).toBe('7')
		expect(ItemIdKeyExtractor({})).toMatch(/^[0-9a-f-]{36}$/)
		expect(LyricKeyExtractor({ text: 't', startTime: 3.5, index: 0 }, 4)).toBe('lyric-4-3.5')
	})
})

describe('sleepify', () => {
	it('resolves undefined after the delay', async () => {
		const start = Date.now()
		expect(await sleepify(20)).toBeUndefined()
		expect(Date.now() - start).toBeGreaterThanOrEqual(15)
	})
})
