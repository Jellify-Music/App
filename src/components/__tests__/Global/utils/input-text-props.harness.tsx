import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { TextInput, type TextInputRef, type ViewRef } from 'nitro-ui-renderer'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import Input from '../../../Global/utils/Input'
import { displayScale } from '../../../../__tests__/support/row-height'
import { deviceServer } from '../../../../__tests__/support/device-server'

const WIDTH = 240
const STRIDE = 8
const EDGE = 48
const SLOW = 60_000

let box: Pick<ViewRef, 'getFrameInWindow'> | null = null

function isDark(colour: string) {
	return [1, 3, 5].every((index) => Number.parseInt(colour.slice(index, index + 2), 16) < 0x80)
}

async function inkIn(from: number, to: number) {
	const frame = box!.getFrameInWindow()
	const top = Math.round(frame.y * displayScale)
	const bottom = Math.round((frame.y + frame.height) * displayScale) - 1
	const endpoint = Platform.OS === 'ios' ? 'simulator-screen-column' : 'screen-column'
	for (let offset = from; offset < to; offset += STRIDE) {
		const x = Math.round(frame.x * displayScale) + offset
		const response = await deviceServer(`/${endpoint}/${x}/${top}/${bottom}`)
		expect(response.ok).toBe(true)
		if (((await response.json()) as string[]).some(isDark)) return true
	}
	return false
}

async function inkSides(textAlign?: 'left' | 'center' | 'right') {
	box = null
	await render(
		<TextInput
			ref={(node: TextInputRef | null) => {
				box = node
			}}
			defaultValue='MM'
			color={0x000000ff}
			fontSize={28}
			textAlign={textAlign}
			layout={{ width: WIDTH, height: 56, marginTop: 120 }}
			style={{ background: 0xffffffff }}
		/>,
	)
	await waitFor(() => expect(box!.getFrameInWindow().width).toBeGreaterThan(0))
	await new Promise((resolve) => setTimeout(resolve, 1500))
	const width = Math.round(WIDTH * displayScale)
	return [await inkIn(0, EDGE), await inkIn(width - EDGE, width)]
}

describe('TextInput textAlign', () => {
	it(
		'keeps the text at the left by default',
		async () => {
			expect(await inkSides()).toEqual([true, false])
		},
		SLOW,
	)

	it(
		'draws the text left of centre for left',
		async () => {
			expect(await inkSides('left')).toEqual([true, false])
		},
		SLOW,
	)

	it(
		'centres the text',
		async () => {
			expect(await inkSides('center')).toEqual([false, false])
		},
		SLOW,
	)

	it(
		'puts the text at the right',
		async () => {
			expect(await inkSides('right')).toEqual([false, true])
		},
		SLOW,
	)
})

describe('TextInput props reach the native input', () => {
	it('forwards textAlign and keyboardType', async () => {
		let input: TextInputRef | null = null
		await render(
			<TextInput
				ref={(node: TextInputRef | null) => {
					input = node
				}}
				textAlign='center'
				keyboardType='numeric'
			/>,
		)
		await waitFor(() => expect(input).not.toBeNull())
		expect(input!.textAlign).toBe('center')
		expect(input!.keyboardType).toBe('numeric')
	})

	it('defaults to left and the default keyboard', async () => {
		let input: TextInputRef | null = null
		await render(
			<TextInput
				ref={(node: TextInputRef | null) => {
					input = node
				}}
			/>,
		)
		await waitFor(() => expect(input).not.toBeNull())
		expect(input!.textAlign).toBe('left')
		expect(input!.keyboardType).toBe('default')
	})

	it('lets Input pass both through', async () => {
		let input: TextInputRef | null = null
		await render(
			<ThemeProvider>
				<Input
					ref={(node) => {
						input = node
					}}
					textAlign='center'
					keyboardType='numeric'
				/>
			</ThemeProvider>,
		)
		await waitFor(() => expect(input).not.toBeNull())
		expect(input!.textAlign).toBe('center')
		expect(input!.keyboardType).toBe('numeric')
	})
})
