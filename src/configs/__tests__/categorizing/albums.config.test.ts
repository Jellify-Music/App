import { describe, expect, test } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import {
	filterForAlbums,
	filterForEPs,
	filterForSingles,
	filterForUnknown,
} from '../../categorizing/albums.config'
import { HIGH_BITRATE_THRESHOLD } from '../../categorizing/audio'
import AlbumRuntimeMinutes from '../../../enums/album-runtime-minutes'

const ticks = (seconds: number): BaseItemDto => ({ RunTimeTicks: seconds * 1000 * 10000 })

describe('AlbumRuntimeMinutes', () => {
	test('has the upstream values', () => {
		expect(AlbumRuntimeMinutes.Single).toBe(10)
		expect(AlbumRuntimeMinutes.EP).toBe(30)
		expect(AlbumRuntimeMinutes.Album).toBe(60)
	})
})

describe('HIGH_BITRATE_THRESHOLD', () => {
	test('is 256000', () => {
		expect(HIGH_BITRATE_THRESHOLD).toBe(256_000)
	})
})

describe('album length predicates', () => {
	test('600 seconds is a single', () => {
		const item = ticks(600)
		expect(filterForSingles(item)).toBe(true)
		expect(filterForEPs(item)).toBe(false)
		expect(filterForAlbums(item)).toBe(false)
	})

	test('601 seconds is an EP', () => {
		const item = ticks(601)
		expect(filterForSingles(item)).toBe(false)
		expect(filterForEPs(item)).toBe(true)
		expect(filterForAlbums(item)).toBe(false)
	})

	test('1800 seconds is an EP', () => {
		const item = ticks(1800)
		expect(filterForSingles(item)).toBe(false)
		expect(filterForEPs(item)).toBe(true)
		expect(filterForAlbums(item)).toBe(false)
	})

	test('1801 seconds is an album', () => {
		const item = ticks(1801)
		expect(filterForSingles(item)).toBe(false)
		expect(filterForEPs(item)).toBe(false)
		expect(filterForAlbums(item)).toBe(true)
	})

	test('a fraction over 600 seconds rounds up into the EP range', () => {
		const item = { RunTimeTicks: 600 * 1000 * 10000 + 1 }
		expect(filterForSingles(item)).toBe(false)
		expect(filterForEPs(item)).toBe(true)
	})

	test('missing ticks count as both single and unknown', () => {
		const item: BaseItemDto = {}
		expect(filterForSingles(item)).toBe(true)
		expect(filterForEPs(item)).toBe(false)
		expect(filterForAlbums(item)).toBe(false)
		expect(filterForUnknown(item)).toBe(true)
	})

	test('known ticks are not unknown, including zero', () => {
		expect(filterForUnknown(ticks(600))).toBe(false)
		expect(filterForUnknown({ RunTimeTicks: 0 })).toBe(false)
	})
})
