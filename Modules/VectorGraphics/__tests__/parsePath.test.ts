import { describe, expect, it } from 'bun:test'
import { CLOSE, CUBIC, LINE, MOVE, parsePath } from '../src/parsePath'

describe('parsePath', () => {
	it('parses absolute and relative moves, lines and closes', () => {
		expect(parsePath('M 10 20 l 5 5 H 40 v -10 Z')).toEqual([
			MOVE,
			10,
			20,
			LINE,
			15,
			25,
			LINE,
			40,
			25,
			LINE,
			40,
			15,
			CLOSE,
		])
	})

	it('treats extra move coordinates as implicit lines', () => {
		expect(parsePath('m 1 1 2 2')).toEqual([MOVE, 1, 1, LINE, 3, 3])
	})

	it('resolves relative cubics against the current point and repeats implicit curves', () => {
		expect(parsePath('M 0,0 c 1,1 2,2 3,3 1,1 2,2 3,3')).toEqual([
			MOVE,
			0,
			0,
			CUBIC,
			1,
			1,
			2,
			2,
			3,
			3,
			CUBIC,
			4,
			4,
			5,
			5,
			6,
			6,
		])
	})

	it('returns to the subpath start after close', () => {
		expect(parsePath('M 10 10 L 20 10 z l 5 5')).toEqual([
			MOVE,
			10,
			10,
			LINE,
			20,
			10,
			CLOSE,
			LINE,
			15,
			15,
		])
	})

	it('reflects control points for smooth cubics', () => {
		expect(parsePath('M 0 0 C 1 1 2 2 3 3 S 5 5 6 6')).toEqual([
			MOVE,
			0,
			0,
			CUBIC,
			1,
			1,
			2,
			2,
			3,
			3,
			CUBIC,
			4,
			4,
			5,
			5,
			6,
			6,
		])
	})

	it('raises quadratics to cubics', () => {
		expect(parsePath('M 0 0 Q 3 3 6 0')).toEqual([MOVE, 0, 0, CUBIC, 2, 2, 4, 2, 6, 0])
	})

	it('parses compact numbers with signs and exponents', () => {
		expect(parsePath('M-1.5-2e1L.5.5')).toEqual([MOVE, -1.5, -20, LINE, 0.5, 0.5])
	})
})
