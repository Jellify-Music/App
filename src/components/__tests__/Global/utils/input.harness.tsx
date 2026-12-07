import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { useRef, useState } from 'react'
import { Platform } from 'nitro-ui-core'
import { View, type TextInputRef, type ViewRef } from 'nitro-ui-renderer'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import Input from '../../../Global/utils/Input'
import useControlledText from '../../../Global/utils/Input/use-controlled-text'
import { spaceTokens } from '../../../../theme/tokens'
import {
	recordPresses,
	stopRecordingPresses,
	viewOfTestID,
} from '../../../../__tests__/support/press'

function makeNative(initial: string) {
	const native = {
		text: initial,
		writes: [] as string[],
		setText: (text: string) => {
			native.writes.push(text)
			native.text = text
		},
	}
	return native
}

function renderParent(
	native: ReturnType<typeof makeNative>,
	initial = '',
	accept: (text: string) => string = (text) => text,
) {
	let current = initial
	let typeNative: (text: string) => void = () => {}
	let setValueState: (text: string) => void = () => {}
	function Parent() {
		const [value, setValue] = useState(initial)
		const target = useRef(native)
		const handle = useControlledText(value, target, (text) => {
			current = accept(text)
			setValue(current)
		})
		typeNative = (text) => {
			native.text = text
			handle(text)
		}
		setValueState = (text) => {
			current = text
			setValue(text)
		}
		return <View />
	}
	return {
		element: <Parent />,
		type: (text: string) => typeNative(text),
		setValue: (text: string) => setValueState(text),
		value: () => current,
	}
}

describe('Input', () => {
	// Android's TextInput crashes on launch when fontSize reaches it as a
	// string. The helper sets its own numeric font size.
	it('resolves its default font size to a number', async () => {
		let input: TextInputRef | null = null
		await render(
			<ThemeProvider>
				<Input
					testID='input'
					ref={(node) => {
						input = node
					}}
				/>
			</ThemeProvider>,
		)
		await waitFor(() => expect(input).not.toBeNull())
		expect(typeof input!.fontSize).toBe('number')
	})

	it('starts with the given value and follows it', async () => {
		let input: TextInputRef | null = null
		const capture = (node: TextInputRef | null) => {
			input = node
		}
		const element = (value: string) => (
			<ThemeProvider>
				<Input value={value} onChangeText={() => {}} ref={capture} />
			</ThemeProvider>
		)
		const view = await render(element('first'))
		await waitFor(() => expect(input!.text).toBe('first'))
		await view.rerender(element('second'))
		await waitFor(() => expect(input!.text).toBe('second'))
	})

	it('keeps fast native typing when several changes commit in one render', async () => {
		const native = makeNative('')
		const parent = renderParent(native)
		await render(parent.element)
		for (const text of ['a', '', 'a', 'ab', 'a', 'ab', 'abc']) parent.type(text)
		await waitFor(() => expect(parent.value()).toBe('abc'))
		expect(native.text).toBe('abc')
		expect(native.writes).toEqual([])
	})

	it('still clears after repeated texts were committed together', async () => {
		const native = makeNative('')
		const parent = renderParent(native)
		await render(parent.element)
		for (const text of ['a', '', 'a']) parent.type(text)
		await waitFor(() => expect(parent.value()).toBe('a'))
		parent.setValue('')
		await waitFor(() => expect(native.text).toBe(''))
	})

	it('resyncs native text when the parent rejects a change', async () => {
		const native = makeNative('a')
		const parent = renderParent(native, 'a', (text) => (text === 'ab' ? 'a' : text))
		await render(parent.element)
		parent.type('ab')
		await waitFor(() => expect(native.text).toBe('a'))
		expect(parent.value()).toBe('a')
	})

	it('still pushes programmatic value changes, such as clearing', async () => {
		let input: TextInputRef | null = null
		const capture = (node: TextInputRef | null) => {
			input = node
		}
		const element = (value: string) => (
			<ThemeProvider>
				<Input value={value} onChangeText={() => {}} ref={capture} />
			</ThemeProvider>
		)
		const view = await render(element('abc'))
		await waitFor(() => expect(input!.text).toBe('abc'))
		await view.rerender(element(''))
		await waitFor(() => expect(input!.text).toBe(''))
	})

	it('passes the keyboard configuration to the native input', async () => {
		let input: TextInputRef | null = null
		await render(
			<ThemeProvider>
				<Input
					autoCapitalize='none'
					autoCorrect={false}
					secureTextEntry
					returnKeyType='done'
					ref={(node) => {
						input = node
					}}
				/>
			</ThemeProvider>,
		)
		await waitFor(() => expect(input).not.toBeNull())
		expect(input!.autoCapitalize).toBe('none')
		expect(input!.autoCorrect).toBe(false)
		expect(input!.secureTextEntry).toBe(true)
		expect(input!.returnKeyType).toBe('done')
	})

	it('does not focus on mount when autoFocus is set', async () => {
		let input: TextInputRef | null = null
		await render(
			<ThemeProvider>
				<Input
					autoFocus
					ref={(node) => {
						input = node
					}}
				/>
			</ThemeProvider>,
		)
		await waitFor(() => expect(input).not.toBeNull())
		await new Promise((resolve) => setTimeout(resolve, 500))
		expect(input!.isFocused).toBe(false)
	})

	it('passes the autofill configuration to the native input', async () => {
		let input: TextInputRef | null = null
		await render(
			<ThemeProvider>
				<Input
					autoComplete='username'
					textContentType='username'
					importantForAutofill='yes'
					ref={(node) => {
						input = node
					}}
				/>
			</ThemeProvider>,
		)
		await waitFor(() => expect(input).not.toBeNull())
		expect(input!.autoComplete).toBe('username')
		expect(input!.textContentType).toBe('username')
		expect(input!.importantForAutofill).toBe('yes')
	})

	it('defaults the iOS clear button to always, and to never beside an appendElement', async () => {
		let plain: TextInputRef | null = null
		let appended: TextInputRef | null = null
		await render(
			<ThemeProvider>
				<Input
					ref={(node) => {
						plain = node
					}}
				/>
				<Input
					appendElement={<View layout={{ width: 10, height: 10 }} />}
					ref={(node) => {
						appended = node
					}}
				/>
			</ThemeProvider>,
		)
		await waitFor(() => expect(appended).not.toBeNull())
		expect(plain!.clearButtonMode).toBe('always')
		expect(appended!.clearButtonMode).toBe('never')
	})

	it('makes room for the manual clear button on Android only, for a non-empty value', async () => {
		const widthOf = async (value: string) => {
			let input: TextInputRef | null = null
			const view = await render(
				<ThemeProvider>
					<View layout={{ width: 300 }}>
						<Input
							value={value}
							onChangeText={() => {}}
							ref={(node) => {
								input = node
							}}
						/>
					</View>
				</ThemeProvider>,
			)
			await waitFor(() => expect(input!.getFrame().width).toBeGreaterThan(0))
			const width = input!.getFrame().width
			await view.unmount()
			return width
		}
		const empty = await widthOf('')
		const filled = await widthOf('x')
		expect(empty).toBeCloseTo(300, 0)
		if (Platform.OS === 'android') expect(filled).toBeLessThan(empty)
		else expect(filled).toBeCloseTo(empty, 0)
	})

	it('insets the field by marginHorizontal and keeps the Android clear button at the edge', async () => {
		recordPresses()
		let box: ViewRef | null = null
		let input: TextInputRef | null = null
		await render(
			<ThemeProvider>
				<View
					ref={(node) => {
						box = node
					}}
					layout={{ width: 300 }}>
					<Input
						value='Sunday Chill'
						onChangeText={() => {}}
						marginHorizontal='4'
						ref={(node) => {
							input = node
						}}
					/>
				</View>
			</ThemeProvider>,
		)
		await waitFor(() => expect(input!.getFrame().width).toBeGreaterThan(0))
		const left = box!.getFrameInWindow().x
		const field = input!.getFrameInWindow()
		expect(field.x - left).toBeCloseTo(spaceTokens['4'], 0)
		if (Platform.OS === 'android') {
			const clear = viewOfTestID('input-clear-button')!.getFrameInWindow()
			expect(clear.x - (field.x + field.width)).toBeCloseTo(spaceTokens['4'], 0)
			expect(clear.x + clear.width - left).toBeCloseTo(300, 0)
		} else {
			expect(field.width).toBeCloseTo(300 - 2 * spaceTokens['4'], 0)
		}
		stopRecordingPresses()
	})
})
