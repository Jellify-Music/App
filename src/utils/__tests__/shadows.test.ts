import { afterEach, describe, expect, it } from 'bun:test'
import { Application } from 'nitro-ui-renderer'
import { supportedShadow } from '../shadows'

const shadow = [{ offsetX: 0, offsetY: 0, blurRadius: 6, color: 0x00000026 }]

describe('supportedShadow', () => {
	afterEach(() => {
		;(Application as { supportsShadows: boolean }).supportsShadows = true
	})

	it('returns the shadow when shadows are supported', () => {
		expect(supportedShadow(shadow)).toBe(shadow)
	})

	it('returns undefined when shadows are unsupported', () => {
		;(Application as { supportsShadows: boolean }).supportsShadows = false
		expect(supportedShadow(shadow)).toBeUndefined()
	})

	it('passes undefined through', () => {
		expect(supportedShadow(undefined)).toBeUndefined()
	})
})
