import { afterEach, describe, expect, fn, it, waitFor } from 'nitro-ui-harness'
import { Alert } from '../src'
import { deviceServer } from '../../../src/__tests__/support/device-server'

async function device(path: string) {
	const response = await deviceServer(path)
	expect(await response.text()).toBe('ok')
}

afterEach(async () => {
	if (Alert.isPresented()) {
		Alert.pressButton(0)
		await waitFor(() => expect(Alert.isPresented()).toBe(false))
	}
})

describe('Alert on Android', () => {
	it('dismisses the shown alert before showing the next one', async () => {
		const onCancel = fn()
		const onDismiss = fn()
		const onOk = fn()
		Alert.alert(
			'Clear all downloads?',
			'This removes every downloaded track.',
			[{ text: 'Cancel', style: 'cancel', onPress: onCancel }],
			{ onDismiss },
		)
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.alert('Error', 'Please enter a valid PR ID (a positive integer)', [
			{ text: 'OK', onPress: onOk },
		])
		await waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1), { timeout: 5000 })
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(0)
		await waitFor(() => expect(onOk).toHaveBeenCalledTimes(1), { timeout: 5000 })
		await waitFor(() => expect(Alert.isPresented()).toBe(false))
		expect(onCancel).not.toHaveBeenCalled()
		expect(onDismiss).toHaveBeenCalledTimes(1)
	}, 15000)

	it('shows the alert again without its callbacks after the Activity is recreated', async () => {
		const onOk = fn()
		const onDismiss = fn()
		Alert.alert(
			'Error',
			'Please enter a valid PR ID (a positive integer)',
			[{ text: 'OK', onPress: onOk }],
			{ onDismiss },
		)
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		await device('/recreate')
		await waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1), { timeout: 5000 })
		await waitFor(() => expect(Alert.isPresented()).toBe(true), { timeout: 5000 })
		Alert.pressButton(0)
		await waitFor(() => expect(Alert.isPresented()).toBe(false), { timeout: 5000 })
		expect(onOk).not.toHaveBeenCalled()
		expect(onDismiss).toHaveBeenCalledTimes(1)
	}, 60000)

	it('drops an alert raised while the app is in the background', async () => {
		const onOk = fn()
		const onDismiss = fn()
		await device('/background')
		try {
			Alert.alert(
				'Error',
				'Please enter a valid PR ID (a positive integer)',
				[{ text: 'OK', onPress: onOk }],
				{ onDismiss },
			)
			expect(Alert.isPresented()).toBe(false)
		} finally {
			await device('/foreground')
		}
		await new Promise((resolve) => setTimeout(resolve, 1000))
		expect(Alert.isPresented()).toBe(false)
		expect(onOk).not.toHaveBeenCalled()
		expect(onDismiss).not.toHaveBeenCalled()
	}, 60000)

	it('keeps an alert on screen while the app is in the background', async () => {
		const onOk = fn()
		const onDismiss = fn()
		Alert.alert(
			'Error',
			'Please enter a valid PR ID (a positive integer)',
			[{ text: 'OK', onPress: onOk }],
			{ onDismiss },
		)
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		await device('/background')
		await device('/foreground')
		await waitFor(() => expect(Alert.isPresented()).toBe(true), { timeout: 5000 })
		expect(onDismiss).not.toHaveBeenCalled()
		Alert.pressButton(0)
		await waitFor(() => expect(onOk).toHaveBeenCalledTimes(1), { timeout: 5000 })
	}, 60000)
})
