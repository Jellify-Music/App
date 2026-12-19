import { describe, expect, it } from 'bun:test'
import buildYearsParam from '../../mapping/build-years-param'

describe('buildYearsParam', () => {
	it('returns undefined without bounds', () => {
		expect(buildYearsParam()).toBeUndefined()
		expect(buildYearsParam(undefined, undefined)).toBeUndefined()
	})

	it('defaults the minimum to 0 when only a maximum is given', () => {
		expect(buildYearsParam(undefined, 3)).toEqual([0, 1, 2, 3])
	})

	it('defaults the maximum to the current year when only a minimum is given', () => {
		const current = new Date().getFullYear()
		expect(buildYearsParam(current - 2)).toEqual([current - 2, current - 1, current])
	})

	it('returns undefined when the minimum is above the maximum', () => {
		expect(buildYearsParam(2000, 1999)).toBeUndefined()
	})

	it('returns an inclusive list of years', () => {
		expect(buildYearsParam(1999, 2001)).toEqual([1999, 2000, 2001])
		expect(buildYearsParam(2000, 2000)).toEqual([2000])
	})
})
