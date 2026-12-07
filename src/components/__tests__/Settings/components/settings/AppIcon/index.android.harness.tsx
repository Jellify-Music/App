import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { getActiveIcon, setIcon } from 'app-appicon'
import jsxRuntime from 'react/jsx-runtime'
import AppIconSettings from '../../../../../Settings/components/settings/AppIcon'
import AppIconCard from '../../../../../Settings/components/settings/AppIcon/card'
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
const selected = new Map<string, boolean>()

function recordSelection() {
	selected.clear()
	const runtime = jsxRuntime as unknown as { jsx: (...args: unknown[]) => unknown }
	const next = runtime.jsx
	runtime.jsx = (...args: unknown[]) => {
		const props = args[1] as Parameters<typeof AppIconCard>[0]
		if (args[0] === AppIconCard) selected.set(props.appIcon.value, props.isSelected)
		return next(...args)
	}
}

async function openPicker() {
	recordPresses()
	recordSelection()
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

describe('App icon picker on Android', () => {
	it('switches to Trans and back to Default natively', async () => {
		await setIcon(nativeName('Pride'))
		await openPicker()
		await waitFor(() => expect(selected.get('Pride')).toBe(true))

		pressTestID('app-icon-Trans')
		await waitFor(async () => expect(await getActiveIcon()).toBe(nativeName('Trans')))

		await waitFor(async () => {
			pressTestID('app-icon-Default')
			expect(await getActiveIcon()).toBe('Default')
		})
	})

	it('shows the success toast', async () => {
		await openPicker()

		pressTestID('app-icon-Pride')
		await waitFor(async () => expect(await getActiveIcon()).toBe(nativeName('Pride')))
		await waitFor(() =>
			expect(toasts).toEqual([{ type: 'success', text1: 'Updated app icon to pride' }]),
		)
	})
})
