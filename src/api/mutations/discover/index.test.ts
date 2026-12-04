import { describe, expect, it } from 'bun:test'
import useDiscoverQueries from '.'

describe('useDiscoverQueries', () => {
	it('is a hook function', () => {
		expect(typeof useDiscoverQueries).toBe('function')
	})
})
