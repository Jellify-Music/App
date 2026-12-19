import { afterEach, describe, expect, fn, it, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { Alert } from '../src'

afterEach(async () => {
	if (Alert.isPresented()) {
		Alert.pressButton(0)
		await waitFor(() => expect(Alert.isPresented()).toBe(false))
	}
})

describe('Alert', () => {
	it('presents a dialog with a single default OK button', async () => {
		const onDismiss = fn()
		Alert.alert('Error', 'Please enter a valid PR ID (a positive integer)', undefined, {
			onDismiss,
		})
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(0)
		await waitFor(() => expect(Alert.isPresented()).toBe(false))
		expect(onDismiss).not.toHaveBeenCalled()
	}, 15000)

	it('presents a title-only dialog', async () => {
		Alert.alert('Update not available')
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
	}, 15000)

	it('fires the onPress of the cancel button of a two button dialog', async () => {
		const onCancel = fn()
		const onClear = fn()
		Alert.alert('Clear all downloads?', 'This removes every downloaded track.', [
			{ text: 'Cancel', style: 'cancel', onPress: onCancel },
			{ text: 'Clear All', style: 'destructive', onPress: onClear },
		])
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(0)
		await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1), { timeout: 5000 })
		expect(onClear).not.toHaveBeenCalled()
		expect(Alert.isPresented()).toBe(false)
	}, 15000)

	it('fires the onPress of the destructive button of a two button dialog', async () => {
		const onCancel = fn()
		const onClear = fn()
		Alert.alert('Clear all downloads?', 'This removes every downloaded track.', [
			{ text: 'Cancel', style: 'cancel', onPress: onCancel },
			{ text: 'Clear All', style: 'destructive', onPress: onClear },
		])
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(1)
		await waitFor(() => expect(onClear).toHaveBeenCalledTimes(1), { timeout: 5000 })
		expect(onCancel).not.toHaveBeenCalled()
	}, 15000)

	it('fires the onPress of the OK button of the update dialog', async () => {
		const onOk = fn()
		Alert.alert('Jellify has been updated!', 'Restart to apply the changes', [
			{ text: 'OK', onPress: onOk },
			{ text: 'Cancel', style: 'cancel' },
		])
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(0)
		await waitFor(() => expect(onOk).toHaveBeenCalledTimes(1), { timeout: 5000 })
	}, 15000)

	it('supports a callback-less button', async () => {
		Alert.alert('Title', 'Message', [{ text: 'Cancel', style: 'cancel' }])
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(0)
		await waitFor(() => expect(Alert.isPresented()).toBe(false))
	}, 15000)

	it('shows the buttons React Native shows for an empty button list', async () => {
		Alert.alert('Title', 'Message', [])
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(0)
		if (Platform.OS === 'ios') {
			await waitFor(() => expect(Alert.isPresented()).toBe(false))
			return
		}
		await new Promise((resolve) => setTimeout(resolve, 1000))
		expect(Alert.isPresented()).toBe(true)
		Alert.alert('Update not available')
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
	}, 15000)
})
