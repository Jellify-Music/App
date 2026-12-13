import { describe, expect, it } from 'nitro-ui-harness'

describe('icon font in a dev bundle', () => {
	it('loads and registers the Material Design Icons font within 3 s', async () => {
		const start = performance.now()
		const font =
			await import('@nitro-ui-vector-icons/material-design-icons/fonts/MaterialDesignIcons.ttf')
		const elapsed = performance.now() - start

		expect(font.default).toMatch(/^nitro_font_[0-9a-f]{64}$/)
		expect(elapsed).toBeLessThan(3000)
	})
})
