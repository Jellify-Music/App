import { expect, test } from 'bun:test'
import type * as RealPlayer from 'nitro-ui-player'
import * as mockPlayer from '../../../../tests/mocks/nitro-ui-player'

type Real = typeof RealPlayer
type Mock = typeof mockPlayer
type Members<T> = Exclude<keyof T, '__type' | 'dispose' | 'equals' | 'name' | 'toString'>

type MissingExports = Exclude<keyof Real, keyof Mock>
type MissingMembers = {
	[K in keyof Real & keyof Mock]: Real[K] extends object
		? Mock[K] extends object
			? Exclude<Members<Real[K]>, Members<Mock[K]>>
			: never
		: never
}[keyof Real & keyof Mock]

const missingExports: [MissingExports] extends [never] ? true : MissingExports = true
const missingMembers: [MissingMembers] extends [never] ? true : MissingMembers = true

test('player mock covers the nitro-ui-player API surface', () => {
	expect(missingExports).toBe(true)
	expect(missingMembers).toBe(true)
})
