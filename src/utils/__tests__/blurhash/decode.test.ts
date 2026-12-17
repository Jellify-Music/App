import { describe, expect, test } from 'bun:test'
import { decodeBlurhash, isValidBlurhash } from '../../blurhash/decode'

const HASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'

describe('decodeBlurhash', () => {
	test('decodes a known hash to known pixels', () => {
		const pixels = decodeBlurhash(HASH, 32, 32)
		expect(pixels.length).toBe(32 * 32 * 4)
		expect(Array.from(pixels.slice(0, 4))).toEqual([135, 164, 177, 255])
		expect(Array.from(pixels.slice((31 * 32 + 31) * 4, (31 * 32 + 31) * 4 + 4))).toEqual([
			133, 142, 147, 255,
		])
	})

	test('is opaque everywhere', () => {
		const pixels = decodeBlurhash(HASH, 8, 8)
		for (let i = 3; i < pixels.length; i += 4) expect(pixels[i]).toBe(255)
	})

	test('rejects non-positive punch and sizes', () => {
		expect(() => decodeBlurhash(HASH, 4, 4, 0)).toThrow()
		expect(() => decodeBlurhash(HASH, 0, 4)).toThrow()
		expect(() => decodeBlurhash(HASH, 4, 0)).toThrow()
	})

	test('rejects malformed hashes', () => {
		expect(isValidBlurhash('')).toBe(false)
		expect(isValidBlurhash('LEHV6nWB2yk8')).toBe(false)
		expect(isValidBlurhash(HASH)).toBe(true)
		expect(() => decodeBlurhash('abc', 4, 4)).toThrow()
	})
})
