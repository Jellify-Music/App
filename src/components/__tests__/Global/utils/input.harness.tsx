import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { View, type TextInputRef } from 'nitro-ui-renderer'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import Input from '../../../Global/utils/Input'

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
})
