import { getDisplayScaleSync } from 'app-deviceinfo'
import { Platform } from 'nitro-ui-core'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, type ViewRef } from 'nitro-ui-renderer'
import Icon from '../../../Global/components/icon'
import mdiFont from '@nitro-ui-vector-icons/material-design-icons/fonts/MaterialDesignIcons.ttf'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { resolveGlyph } from '../../../../theme/icon-glyph'

const UPSTREAM_BOX_PIXELS: Record<string, Record<number, number>> = {
	'android@2.625': { 28: 76, 34: 92 },
	'ios@3': { 28: 85, 34: 103 },
}

const LABEL_PIXELS_AT_UPSTREAM_FONT: Record<string, Record<number, number>> = {
	'android@2.625': { 28: 74, 34: 90 },
}

const scale = getDisplayScaleSync()
const device = `${Platform.OS}@${scale}`
const platform = Platform.OS === 'ios' ? 'ios' : 'android'

async function frameOf(element: React.ReactNode) {
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					view = node
				}}
				layout={{
					alignSelf: 'flex-start',
					flexDirection: 'row',
					alignItems: 'flex-start',
				}}>
				{element}
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
	const frame = view!.getFrame()
	return { width: Math.round(frame.width * scale), height: Math.round(frame.height * scale) }
}

describe('Icon', () => {
	it('has upstream pixel values for this device', () => {
		expect(UPSTREAM_BOX_PIXELS[device]).toBeDefined()
	})

	for (const size of [28, 34]) {
		it(`is as many pixels tall as upstream's icon at size ${size}`, async () => {
			const { height } = await frameOf(<Icon name='chevron-right' size={size} />)
			expect(height).toBe(UPSTREAM_BOX_PIXELS[device]![size]!)
		})
	}

	if (platform === 'ios') {
		for (const size of [28, 34]) {
			it(`is as many pixels wide as upstream's icon at size ${size}`, async () => {
				const { width } = await frameOf(<Icon name='chevron-right' size={size} />)
				expect(width).toBe(UPSTREAM_BOX_PIXELS[device]![size]!)
			})
		}
	}

	if (platform === 'android') {
		for (const size of [28, 34]) {
			it(`draws the glyph at upstream's pixel font size at size ${size}`, async () => {
				const { height } = await frameOf(
					<Text font={mdiFont} fontSize={size}>
						{resolveGlyph('chevron-right')}
					</Text>,
				)
				expect(height).toBe(LABEL_PIXELS_AT_UPSTREAM_FONT[device]![size]!)
			})
		}
	}
})
