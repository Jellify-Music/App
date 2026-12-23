import { describe, expect, it } from 'bun:test'
import { ApiLimits } from '../../../../configs/querying/index.config'
import { pageOfLetter, type LetterIndexEntry } from '../../../queries/track/letter-index'

// Letters as GET /Jellify/LetterIndex returns them for 4,000 tracks sorted by Name.
const index: LetterIndexEntry[] = [
	{ Letter: '#', StartIndex: 0, Count: 77 },
	{ Letter: 'A', StartIndex: 77, Count: 88 },
	{ Letter: 'B', StartIndex: 165, Count: 222 },
	{ Letter: 'R', StartIndex: 2214, Count: 201 },
	{ Letter: 'S', StartIndex: 2415, Count: 640 },
	{ Letter: 'Z', StartIndex: 3958, Count: 42 },
]

describe('pageOfLetter', () => {
	it('returns the page that holds the letter’s first track', () => {
		expect(ApiLimits.Library).toBe(400)
		expect(pageOfLetter(index, 'S')).toBe(6)
		expect(pageOfLetter(index, 'B')).toBe(0)
		expect(pageOfLetter(index, 'Z')).toBe(9)
	})

	it('accepts the lowercase letter the alphabet bar passes', () => {
		expect(pageOfLetter(index, 's')).toBe(6)
		expect(pageOfLetter(index, '#')).toBe(0)
	})

	it('goes to the next letter with tracks when a letter has none', () => {
		expect(pageOfLetter(index, 'C')).toBe(Math.floor(2214 / 400))
		expect(pageOfLetter(index, 'T')).toBe(Math.floor(3958 / 400))
	})

	it('returns undefined after the last letter with tracks', () => {
		expect(pageOfLetter(index.slice(0, 5), 'Y')).toBeUndefined()
		expect(pageOfLetter([], 'A')).toBeUndefined()
	})
})
