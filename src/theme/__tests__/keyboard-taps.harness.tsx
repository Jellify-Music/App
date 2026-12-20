import { afterEach, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import {
	GestureRecognizerState,
	Keyboard,
	View,
	useKeyboardInset,
	type TapGestureRecognizer,
	type TextInputRef,
	type ViewRef,
} from 'nitro-ui-renderer'
import Input from '../../components/Global/utils/Input'
import RecycledList, {
	type RecycledListRef,
} from '../../components/Global/components/Lists/recycled-list'
import { ThemeProvider } from '../ThemeProvider'
import { usePressable, type PressableOptions } from '../pressable'
import { usePressGesture } from '../../hooks/gestures/press'
import type { KeyboardShouldPersistTaps } from '../keyboard-taps'
import { textInputByTestID } from '../../__tests__/support/text-inputs'
import {
	pressedView,
	recognizerOfTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../__tests__/support/press'

type Recognizer = {
	onLongPress: (
		event: { state: GestureRecognizerState; numberOfTouches: number },
		view: unknown,
	) => void
}

const rows: Record<string, Recognizer> = {}

let nativeRow: { recognizer: TapGestureRecognizer | Recognizer; view: ViewRef | null } | undefined

let keyboard = 0

let list: RecycledListRef | null = null

const keyboardTimeout = { timeout: 10000 }

function KeyboardProbe() {
	keyboard = useKeyboardInset()
	return null
}

function Row({ name, ...options }: PressableOptions & { name: string }) {
	rows[name] = usePressable(options)![0] as unknown as Recognizer
	return <View layout={{ height: 60 }} />
}

/** A row pressed through a native gesture, as upstream's swipeable rows are (react-native-gesture-handler). */
function NativeRow({ onPress }: { onPress: () => void }) {
	const gesture = usePressGesture({ onDeactivate: (e) => !e.canceled && onPress() })
	const recognizer = gesture.recognizers[0] as TapGestureRecognizer | Recognizer
	return (
		<View
			layout={{ height: 60 }}
			gestureRecognizers={gesture.recognizers}
			ref={(view) => {
				// A recycled row unmounts and disposes its recognizer, so only a mounted row can be tapped.
				nativeRow = view ? { recognizer, view } : undefined
			}}
		/>
	)
}

function tapNativeRow() {
	const { recognizer, view } = nativeRow!
	if ('onTap' in recognizer && recognizer.onTap) {
		recognizer.onTap(recognizer, view!)
		return
	}
	const press = recognizer as Recognizer
	press.onLongPress({ state: GestureRecognizerState.Began, numberOfTouches: 1 }, view)
	press.onLongPress({ state: GestureRecognizerState.Ended, numberOfTouches: 1 }, view)
}

function handlers() {
	return { onPress: fn(), onPressIn: fn(), onLongPress: fn() }
}

async function renderList(
	row: ReturnType<typeof handlers>,
	keyboardShouldPersistTaps?: KeyboardShouldPersistTaps,
	nested?: KeyboardShouldPersistTaps,
) {
	const renderRow = () =>
		nested ? (
			<RecycledList
				horizontal
				keyboardShouldPersistTaps={nested}
				layout={{ height: 60, flex: 0 }}
				data={['card']}
				keyExtractor={(item) => item}
				renderItem={() => <Row name='row' opacity={0.5} {...row} />}
			/>
		) : (
			<Row name='row' opacity={0.5} {...row} />
		)
	await renderRows(renderRow, keyboardShouldPersistTaps)
	await waitFor(() => expect(rows.row).toBeDefined())
}

async function renderRows(
	renderRow: (item: string) => React.ReactNode,
	keyboardShouldPersistTaps?: KeyboardShouldPersistTaps,
	data = ['row'],
) {
	const header = (
		<View layout={{ paddingTop: 80, paddingHorizontal: 16 }}>
			<Input testID='keyboard-taps-input' />
		</View>
	)
	await render(
		<ThemeProvider>
			<RecycledList
				ref={(handle) => {
					list = handle
				}}
				testID='keyboard-taps-list'
				keyboardShouldPersistTaps={keyboardShouldPersistTaps}
				ListHeaderComponent={header}
				data={data}
				keyExtractor={(item) => item}
				renderItem={({ item }) => renderRow(item)}
			/>
			<KeyboardProbe />
		</ThemeProvider>,
	)
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Waits until the keyboard inset stops moving, so a tap sees the keyboard as it will stay. */
async function settledKeyboard() {
	let previous = -1
	while (previous !== keyboard) {
		previous = keyboard
		await wait(300)
	}
	return keyboard
}

/** Focuses the input and reports whether a software keyboard came up (iOS simulators may use a hardware one). */
async function focusInput(): Promise<{ input: TextInputRef; softKeyboard: boolean }> {
	await waitFor(() => expect(textInputByTestID('keyboard-taps-input')).toBeDefined())
	const input = textInputByTestID('keyboard-taps-input')!
	await waitFor(() => expect(input.focus()).toBe(true))
	await waitFor(() => expect(input.isFocused).toBe(true))
	if (Platform.OS === 'android')
		await waitFor(() => expect(keyboard).toBeGreaterThan(0), keyboardTimeout)
	else await waitFor(() => expect(keyboard).toBeGreaterThan(0), keyboardTimeout).catch(() => {})
	return { input, softKeyboard: (await settledKeyboard()) > 0 }
}

function tapRow(state: GestureRecognizerState, view = pressedView(), name = 'row') {
	rows[name]!.onLongPress({ state, numberOfTouches: 1 }, view)
	return view
}

afterEach(async () => {
	textInputByTestID('keyboard-taps-input')?.blur()
	stopRecordingPresses()
	for (const name of Object.keys(rows)) delete rows[name]
	nativeRow = undefined
	list = null
	if ((await settledKeyboard()) > 0) await Keyboard.dismiss().catch(() => {})
	await waitFor(() => expect(keyboard).toBe(0), keyboardTimeout)
})

describe('keyboardShouldPersistTaps', () => {
	it('closes the keyboard on the first tap on a row and opens it on the second (never)', async () => {
		const row = handlers()
		await renderList(row)
		const { input, softKeyboard } = await focusInput()

		const view = tapRow(GestureRecognizerState.Began)
		await wait(0)
		expect(view.opacity).toBe(softKeyboard ? 1 : 0.5)
		tapRow(GestureRecognizerState.Ended, view)

		if (!softKeyboard) {
			expect(row.onPress).toHaveBeenCalledTimes(1)
			expect(input.isFocused).toBe(true)
			return
		}
		expect(row.onPressIn).not.toHaveBeenCalled()
		expect(row.onPress).not.toHaveBeenCalled()
		await waitFor(() => expect(input.isFocused).toBe(false))
		await waitFor(() => expect(keyboard).toBe(0), keyboardTimeout)

		tapRow(GestureRecognizerState.Began)
		tapRow(GestureRecognizerState.Ended)
		expect(row.onPress).toHaveBeenCalledTimes(1)
	})

	it('runs onPress from an accessibility click and keeps the keyboard open (never)', async () => {
		const row = handlers()
		await renderList(row)
		const { input, softKeyboard } = await focusInput()
		const click = (state: GestureRecognizerState) =>
			rows.row!.onLongPress({ state, numberOfTouches: 0 }, pressedView())

		click(GestureRecognizerState.Began)
		click(GestureRecognizerState.Ended)

		expect(row.onPress).toHaveBeenCalledTimes(1)
		if (!softKeyboard) return
		await wait(500)
		expect(input.isFocused).toBe(true)
		expect(keyboard).toBeGreaterThan(0)
	})

	it('closes the keyboard on a long press instead of calling onLongPress (never)', async () => {
		const row = handlers()
		await renderList(row)
		const { input, softKeyboard } = await focusInput()
		if (!softKeyboard) return

		tapRow(GestureRecognizerState.Began)
		await wait(700)
		tapRow(GestureRecognizerState.Ended)

		expect(row.onLongPress).not.toHaveBeenCalled()
		expect(row.onPress).not.toHaveBeenCalled()
		await waitFor(() => expect(input.isFocused).toBe(false))
	})

	it('keeps the keyboard open when the touch turns into a scroll (never)', async () => {
		const row = handlers()
		await renderList(row)
		const { input, softKeyboard } = await focusInput()
		if (!softKeyboard) return

		tapRow(GestureRecognizerState.Began)
		tapRow(GestureRecognizerState.Cancelled)
		await wait(300)

		expect(row.onPress).not.toHaveBeenCalled()
		expect(input.isFocused).toBe(true)
		expect(keyboard).toBeGreaterThan(0)
	})

	it('takes the tap in an inner list that persists taps when the outer list does not', async () => {
		const row = handlers()
		await renderList(row, 'never', 'always')
		const { input, softKeyboard } = await focusInput()
		if (!softKeyboard) return

		tapRow(GestureRecognizerState.Began)
		tapRow(GestureRecognizerState.Ended)

		expect(row.onPress).not.toHaveBeenCalled()
		await waitFor(() => expect(input.isFocused).toBe(false))
	})

	it('runs a native tap on a row and also closes the keyboard (never)', async () => {
		const onPress = fn()
		await renderRows(() => <NativeRow onPress={onPress} />)
		await waitFor(() => expect(nativeRow).toBeDefined())
		const { input, softKeyboard } = await focusInput()

		// The list can recycle the row and dispose the recognizer recorded first; reading a disposed
		// recognizer throws before it runs, so retry until the mounted row's recognizer takes the tap.
		await waitFor(() => tapNativeRow())

		expect(onPress).toHaveBeenCalledTimes(1)
		if (!softKeyboard) {
			expect(input.isFocused).toBe(true)
			return
		}
		await waitFor(() => expect(input.isFocused).toBe(false))
	})

	it('runs a native tap on a row and keeps the keyboard open (always)', async () => {
		const onPress = fn()
		await renderRows(() => <NativeRow onPress={onPress} />, 'always')
		await waitFor(() => expect(nativeRow).toBeDefined())
		const { input } = await focusInput()

		// The list can recycle the row and dispose the recognizer recorded first; reading a disposed
		// recognizer throws before it runs, so retry until the mounted row's recognizer takes the tap.
		await waitFor(() => tapNativeRow())

		expect(onPress).toHaveBeenCalledTimes(1)
		await wait(300)
		expect(input.isFocused).toBe(true)
	})

	for (const mode of ['always', 'handled'] as const) {
		it(`lets the tap reach the row and keeps the keyboard open (${mode})`, async () => {
			const row = handlers()
			await renderList(row, mode)
			const { input } = await focusInput()

			tapRow(GestureRecognizerState.Began)
			tapRow(GestureRecognizerState.Ended)

			expect(row.onPress).toHaveBeenCalledTimes(1)
			expect(input.isFocused).toBe(true)
		})
	}

	it('closes the keyboard on a tap outside every row and input (never)', async () => {
		recordPresses()
		const row = handlers()
		await renderList(row)
		const { input, softKeyboard } = await focusInput()
		const tap = recognizerOfTestID('keyboard-taps-list') as unknown as TapGestureRecognizer
		const list = {} as ViewRef

		expect(tap.gestureRecognizerShouldBegin!(tap, list)).toBe(softKeyboard)
		if (!softKeyboard) return
		tap.onTap!(tap, list)

		await waitFor(() => expect(input.isFocused).toBe(false))
		await waitFor(() => expect(keyboard).toBe(0), keyboardTimeout)
		expect(tap.gestureRecognizerShouldBegin!(tap, list)).toBe(false)
	})

	it('leaves the keyboard open when a row handles the tap (handled)', async () => {
		recordPresses()
		const row = handlers()
		await renderList(row, 'handled')
		const { input, softKeyboard } = await focusInput()
		if (!softKeyboard) return
		const tap = recognizerOfTestID('keyboard-taps-list') as unknown as TapGestureRecognizer
		const list = {} as ViewRef

		expect(tap.gestureRecognizerShouldBegin!(tap, list)).toBe(true)
		const view = tapRow(GestureRecognizerState.Began)
		expect(tap.gestureRecognizerShouldBegin!(tap, list)).toBe(false)
		tapRow(GestureRecognizerState.Ended, view)

		expect(row.onPress).toHaveBeenCalledTimes(1)
		expect(input.isFocused).toBe(true)
	})

	it('never closes the keyboard from the list (always)', async () => {
		recordPresses()
		await renderList(handlers(), 'always')
		const { softKeyboard } = await focusInput()
		if (!softKeyboard) return
		const tap = recognizerOfTestID('keyboard-taps-list') as unknown as TapGestureRecognizer

		expect(tap.gestureRecognizerShouldBegin!(tap, {} as ViewRef)).toBe(false)
	})

	describe('after the input scrolls out of the list', () => {
		const data = Array.from({ length: 80 }, (_, index) => `row-${index}`)

		async function scrollPastInput() {
			const { input, softKeyboard } = await focusInput()
			await waitFor(() => expect(list).not.toBeNull())
			list!.scrollToOffset({ offset: 3000, animated: false })
			await waitFor(() => expect(rows['row-54']).toBeDefined())
			const keyboardStayed = softKeyboard && (await settledKeyboard()) > 0
			if (Platform.OS === 'android') expect(keyboardStayed).toBe(true)
			return { input, keyboardStayed }
		}

		it('closes the keyboard on the first tap on a row and opens it on the second (never)', async () => {
			const row = handlers()
			await renderRows((item) => <Row name={item} opacity={0.5} {...row} />, 'never', data)
			const { keyboardStayed } = await scrollPastInput()
			if (!keyboardStayed) return

			tapRow(GestureRecognizerState.Began, pressedView(), 'row-55')
			tapRow(GestureRecognizerState.Ended, pressedView(), 'row-55')

			expect(row.onPress).not.toHaveBeenCalled()
			await waitFor(() => expect(keyboard).toBe(0), keyboardTimeout)

			tapRow(GestureRecognizerState.Began, pressedView(), 'row-55')
			tapRow(GestureRecognizerState.Ended, pressedView(), 'row-55')
			expect(row.onPress).toHaveBeenCalledTimes(1)
		})

		it('runs a native tap on a row and also closes the keyboard (never)', async () => {
			const onPress = fn()
			await renderRows(
				(item) =>
					item === 'row-55' ? (
						<NativeRow onPress={onPress} />
					) : (
						<Row name={item} onPress={() => {}} />
					),
				'never',
				data,
			)
			const { keyboardStayed } = await scrollPastInput()
			if (!keyboardStayed) return
			// The keyboard resizes the list, which can leave the native row out of the drawn rows.
			await waitFor(() => {
				if (!nativeRow)
					list!.scrollToIndex({
						index: data.indexOf('row-55'),
						viewPosition: 0.5,
						animated: false,
					})
				expect(nativeRow).toBeDefined()
			}, keyboardTimeout)

			// The list can recycle the row and dispose the recognizer recorded first; reading a disposed
			// recognizer throws before it runs, so retry until the mounted row's recognizer takes the tap.
			await waitFor(() => tapNativeRow())

			expect(onPress).toHaveBeenCalledTimes(1)
			await waitFor(() => expect(keyboard).toBe(0), keyboardTimeout)
		})

		it('keeps the keyboard open on a tap on a row (always)', async () => {
			const row = handlers()
			await renderRows((item) => <Row name={item} {...row} />, 'always', data)
			const { keyboardStayed } = await scrollPastInput()
			if (!keyboardStayed) return

			tapRow(GestureRecognizerState.Began, pressedView(), 'row-55')
			tapRow(GestureRecognizerState.Ended, pressedView(), 'row-55')

			expect(row.onPress).toHaveBeenCalledTimes(1)
			await wait(500)
			expect(keyboard).toBeGreaterThan(0)
		})
	})
})
