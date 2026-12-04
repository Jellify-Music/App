import { describe, expect, it } from 'bun:test'
import useDiscoverQueries from '../../../mutations/discover'

describe('useDiscoverQueries', () => {
	it('is a hook function', () => {
		expect(typeof useDiscoverQueries).toBe('function')
	})
})
