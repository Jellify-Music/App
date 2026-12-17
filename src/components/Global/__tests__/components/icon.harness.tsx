import { describe, expect, it, render } from 'nitro-ui-harness'
import { Text, View } from 'nitro-ui-renderer'
import mdiFont from '@nitro-ui-vector-icons/material-design-icons/fonts/MaterialDesignIcons.ttf'
import { resolveGlyph } from '../../../../theme/icon-glyph'
import Icon from '../../components/icon'

type Measured = { getFrame: () => { width: number; height: number } }

const SIZE = 40

async function glyphWidths() {
	const views: Record<string, Measured | undefined> = {}
	const glyph = (key: string, allowFontScaling?: boolean) => (
		<Text
			key={key}
			font={mdiFont}
			fontSize={SIZE}
			{...(allowFontScaling === undefined ? {} : { allowFontScaling })}
			ref={(node) => {
				views[key] = (node as Measured | null) ?? undefined
			}}>
			{resolveGlyph('play')}
		</Text>
	)
	await render(
		<View layout={{ flexDirection: 'column', alignItems: 'flex-start' }}>
			{glyph('scaled')}
			{glyph('fixed', false)}
		</View>,
	)
	return { scaled: views.scaled!.getFrame().width, fixed: views.fixed!.getFrame().width }
}

async function iconFrame() {
	let frame: Measured | undefined
	await render(
		<View layout={{ flexDirection: 'column', alignItems: 'flex-start' }}>
			<View
				ref={(node) => {
					frame = (node as Measured | null) ?? undefined
				}}>
				<Icon name='play' size={SIZE} />
			</View>
		</View>,
	)
	return frame!.getFrame()
}

describe('Icon font scaling', () => {
	it('sizes a glyph with allowFontScaling false in dp whatever the font scale', async () => {
		const { scaled, fixed } = await glyphWidths()
		expect(fixed).toBeLessThan(SIZE + 1)
		expect(scaled).toBeGreaterThanOrEqual(fixed)
	})

	it('keeps the icon frame at its size under a non-1 font scale', async () => {
		const { width } = await iconFrame()
		expect(width).toBeLessThan(SIZE + 1)
	})
})
