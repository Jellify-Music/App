import { expect, test } from 'bun:test'
import { INFO_CAPTIONS } from '../../../configs/messaging/info'
import { PRIVACY_POLICY_URL, SOURCE_CODE_URL } from '../../../configs/privacy.config'
import { pickRandomItemFromArray } from '../../parsing/random'

test('pickRandomItemFromArray stays in bounds', () => {
	const original = Math.random
	Math.random = () => 0.9999999
	expect(pickRandomItemFromArray([1, 2, 3])).toBe(3)
	Math.random = () => 0
	expect(pickRandomItemFromArray([1, 2, 3])).toBe(1)
	Math.random = original
})

test('constants', () => {
	expect(INFO_CAPTIONS).toHaveLength(19)
	expect(PRIVACY_POLICY_URL).toBe('https://jellify.app/privacy')
	expect(SOURCE_CODE_URL).toBe('https://jellify.app/open-source')
})
