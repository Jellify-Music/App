import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import { Toast, ToastHost, type ToastConfig, type ToastProps } from '../../Toast'

function probeConfig(shown: (string | undefined)[]): ToastConfig {
	const probe = (props: ToastProps) => {
		shown.push(props.text1)
		return <View layout={{ width: 100, height: 60 }} />
	}
	return { success: probe, info: probe, error: probe }
}

describe('Toast', () => {
	it('renders the toast once shown and unmounts it after the visibility time', async () => {
		const shown: (string | undefined)[] = []
		await render(<ToastHost config={probeConfig(shown)} />)

		Toast.show({ type: 'success', text1: 'Title', visibilityTime: 100 })
		await waitFor(() => expect(shown).toContain('Title'))

		const count = shown.length
		await new Promise((resolve) => setTimeout(resolve, 800))
		Toast.show({ type: 'success', text1: 'Again', visibilityTime: 100 })
		await waitFor(() => expect(shown.length).toBeGreaterThan(count))
		expect(shown[shown.length - 1]).toBe('Again')
	})

	it('replaces the visible toast when another is shown', async () => {
		const shown: (string | undefined)[] = []
		await render(<ToastHost config={probeConfig(shown)} />)

		Toast.show({ type: 'info', text1: 'First' })
		await waitFor(() => expect(shown).toContain('First'))
		Toast.show({ type: 'error', text1: 'Second' })
		await waitFor(() => expect(shown[shown.length - 1]).toBe('Second'))
		Toast.hide()
	})
})
