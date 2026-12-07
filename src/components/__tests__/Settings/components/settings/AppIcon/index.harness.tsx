import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { getActiveIcon, setIcon } from 'app-appicon'
import AppIconSettings from '../../../../../Settings/components/settings/AppIcon'
import { ThemeProvider } from '../../../../../../theme/ThemeProvider'
import {
	hasPress,
	recordPresses,
	stopRecordingPresses,
} from '../../../../../../__tests__/support/press'

async function openPicker() {
	recordPresses()
	await render(
		<ThemeProvider>
			<AppIconSettings />
		</ThemeProvider>,
	)
	await waitFor(() => expect(hasPress('Jellify')).toBe(true))
}

afterEach(() => {
	stopRecordingPresses()
})

describe('App icon picker', () => {
	it('renders the three icon cards starting on Default', async () => {
		await openPicker()
		for (const label of ['Jellify', 'Trans', 'Pride']) expect(hasPress(label)).toBe(true)
		expect(await getActiveIcon()).toBe('Default')
	})

	it('rejects an unknown icon name and keeps the active icon', async () => {
		await expect(setIcon('DoesNotExist')).rejects.toBeDefined()
		expect(await getActiveIcon()).toBe('Default')
	})
})
