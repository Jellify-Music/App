import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { getActiveIcon, setIcon } from 'app-appicon'
import AppIconSettings from '../../../../../Settings/components/settings/AppIcon'
import { ThemeProvider } from '../../../../../../theme/ThemeProvider'
import { setToastHandlers } from '../../../../../Toast/toast-ref'
import {
	hasPress,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../../../../__tests__/support/press'
import { APP_ICONS } from '../../../../../../configs/styling/icon'

const nativeName = (value: string) => APP_ICONS.find((icon) => icon.value === value)!.nativeName

let toasts: { type?: string; text1?: string }[] = []

async function openPicker() {
	recordPresses()
	await render(
		<ThemeProvider>
			<AppIconSettings />
		</ThemeProvider>,
	)
	await waitFor(() => expect(hasPress('Jellify')).toBe(true))
}

beforeEach(() => {
	toasts = []
	setToastHandlers({ show: (params) => toasts.push(params), hide: () => {} })
})

afterEach(async () => {
	stopRecordingPresses()
	setToastHandlers(undefined)
	await setIcon('Default').catch(() => {})
})

describe('App icon picker', () => {
	it('renders the three icon cards starting on Default', async () => {
		await openPicker()
		for (const label of ['Jellify', 'Trans', 'Pride']) expect(hasPress(label)).toBe(true)
		expect(await getActiveIcon()).toBe('Default')
	})

	it('switches to Trans and back to Default natively', async () => {
		await openPicker()

		pressTestID('app-icon-Trans')
		await waitFor(async () => expect(await getActiveIcon()).toBe(nativeName('Trans')))

		await waitFor(async () => {
			pressTestID('app-icon-Default')
			expect(await getActiveIcon()).toBe('Default')
		})
	})

	it('shows the success toast on Android only', async () => {
		await openPicker()

		pressTestID('app-icon-Pride')
		await waitFor(async () => expect(await getActiveIcon()).toBe(nativeName('Pride')))
		if (Platform.OS === 'android') {
			await waitFor(() =>
				expect(toasts).toEqual([{ type: 'success', text1: 'Updated app icon to pride' }]),
			)
		} else {
			expect(toasts).toEqual([])
		}
	})

	it('rejects an unknown icon name and keeps the active icon', async () => {
		await expect(setIcon('DoesNotExist')).rejects.toBeDefined()
		expect(await getActiveIcon()).toBe('Default')
	})
})
