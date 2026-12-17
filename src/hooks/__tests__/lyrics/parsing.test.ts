import { describe, expect, it } from 'bun:test'
import { findCurrentLineIndex, parseLyrics } from '../../lyrics/parsing'

describe('parseLyrics', () => {
	it('is empty without lyrics', () => {
		expect(parseLyrics(undefined)).toEqual([])
	})

	it('drops empty lines, converts ticks to seconds and sorts by time', () => {
		const parsed = parseLyrics([
			{ Text: 'second', Start: 30_000_000 },
			{ Text: '', Start: 10_000_000 },
			{ Text: 'first', Start: 15_000_000 },
			{ Text: undefined, Start: 0 },
		])

		expect(parsed).toEqual([
			{ text: 'first', startTime: 1.5, index: 1 },
			{ text: 'second', startTime: 3, index: 0 },
		])
	})

	it('gives a line without Start a NaN start time', () => {
		expect(parseLyrics([{ Text: 'line' }])[0]!.startTime).toBeNaN()
	})
})

describe('findCurrentLineIndex', () => {
	const times = [1, 3, 6, 10]

	it('is -1 before the first line, without lines or without a position', () => {
		expect(findCurrentLineIndex(times, 0.5)).toBe(-1)
		expect(findCurrentLineIndex([], 5)).toBe(-1)
		expect(findCurrentLineIndex(times, null)).toBe(-1)
		expect(findCurrentLineIndex(times, undefined)).toBe(-1)
	})

	it('finds the last line starting at or before the position', () => {
		expect(findCurrentLineIndex(times, 1)).toBe(0)
		expect(findCurrentLineIndex(times, 5.99)).toBe(1)
		expect(findCurrentLineIndex(times, 6)).toBe(2)
		expect(findCurrentLineIndex(times, 500)).toBe(3)
	})
})
