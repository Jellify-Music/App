import {
	afterAll,
	afterEach,
	beforeAll,
	cleanup,
	describe,
	expect,
	fn,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { NavigationContainer, createStackNavigator, useNavigation } from 'nitro-ui-navigation'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { useLayoutEffect, useState } from 'react'
import type { StackNavigationProp } from 'nitro-ui-navigation'
import { getJellifyNavTheme } from '../../components/theme'
import { usePressable } from '../../theme/pressable'
import { pressTestID, recordPresses, stopRecordingPresses } from '../../__tests__/support/press'

type ParamList = { Screen: undefined }

const Stack = createStackNavigator<ParamList>()

const views: { header: ViewRef | null; content: ViewRef | null } = { header: null, content: null }

function HeaderButton({ testID, onPress }: { testID: string; onPress: () => void }) {
	const pressable = usePressable({ onPress })
	return (
		<View testID={testID} gestureRecognizers={pressable} layout={{ width: 32, height: 32 }} />
	)
}

let toggleEditing: () => void = () => {}

function Screen({ onPress }: { onPress: () => void }) {
	const navigation = useNavigation<StackNavigationProp<ParamList, 'Screen'>>()
	const [editing, setEditing] = useState(false)

	useLayoutEffect(() => {
		toggleEditing = () => setEditing((value) => !value)
	}, [])

	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => (
				<View
					ref={(view) => {
						views.header = view
					}}
					layout={{ flexDirection: 'row', gap: 8 }}>
					{editing ? (
						<HeaderButton testID='header-right-cancel' onPress={() => {}} />
					) : null}
					<HeaderButton testID='header-right-edit' onPress={onPress} />
				</View>
			),
		})
	}, [navigation, editing, onPress])

	return (
		<View
			ref={(view) => {
				views.content = view
			}}
			layout={{ flex: 1 }}
		/>
	)
}

async function renderStack(onPress: () => void) {
	await render(
		<NavigationContainer theme={getJellifyNavTheme('haze', 'light')}>
			<Stack.Navigator>
				<Stack.Screen name='Screen'>{() => <Screen onPress={onPress} />}</Stack.Screen>
			</Stack.Navigator>
		</NavigationContainer>,
	)
	return waitFor(() => {
		const header = views.header!.getFrameInWindow()
		const content = views.content!.getFrameInWindow()
		expect(header.width).toBeGreaterThan(0)
		expect(header.x).toBeGreaterThan(content.width / 2)
		expect(header.y + header.height).toBeLessThanOrEqual(content.y)
		return { header, content }
	})
}

describe('stack headerRight', () => {
	beforeAll(recordPresses)
	afterAll(stopRecordingPresses)
	afterEach(cleanup)

	it('renders the element at the end of the navigation bar', async () => {
		const { header, content } = await renderStack(() => {})
		expect(header.width).toBeCloseTo(32, 0)
		expect(header.height).toBeCloseTo(32, 0)
		expect(header.y + header.height).toBeLessThanOrEqual(content.y)
		expect(header.x).toBeGreaterThan(content.width / 2)
		expect(header.x + header.width).toBeLessThanOrEqual(content.x + content.width)
	})

	it('calls the handler of a pressed control', async () => {
		const onPress = fn()
		await renderStack(onPress)
		pressTestID('header-right-edit')
		expect(onPress).toHaveBeenCalledTimes(1)
	})

	it('updates the same native item when the element changes', async () => {
		const { header, content } = await renderStack(() => {})
		const view = views.header
		toggleEditing()
		const wider = await waitFor(() => {
			const frame = views.header!.getFrameInWindow()
			expect(frame.width).toBeCloseTo(72, 0)
			return frame
		})
		expect(views.header).toBe(view)
		expect(Math.abs(wider.x + wider.width - (header.x + header.width))).toBeLessThanOrEqual(4)
		expect(wider.y + wider.height).toBeLessThanOrEqual(content.y)
	})
})
