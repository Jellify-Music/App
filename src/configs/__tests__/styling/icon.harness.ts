import { Platform } from 'nitro-ui-core'
import { describe, expect, it } from 'nitro-ui-harness'
import { APP_ICONS } from '../../styling/icon'

describe('APP_ICONS', () => {
	it('lists the icons in order', () => {
		expect(APP_ICONS.map(({ value, label }) => ({ value, label }))).toEqual([
			{ value: 'Default', label: 'Jellify' },
			{ value: 'Trans', label: 'Trans' },
			{ value: 'Pride', label: 'Pride' },
		])
	})

	it('uses the native name of the platform', () => {
		const ios = Platform.OS === 'ios'
		expect(APP_ICONS.map((icon) => icon.nativeName)).toEqual([
			'Default',
			ios ? 'trans-icon-composer' : 'Trans',
			ios ? 'gay-icon-composer' : 'Pride',
		])
	})

	it('has a light and dark preview for each icon', () => {
		for (const icon of APP_ICONS) {
			expect(icon.preview.light).toBeDefined()
			expect(icon.preview.dark).toBeDefined()
		}
	})
})
