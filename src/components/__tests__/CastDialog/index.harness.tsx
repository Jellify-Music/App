import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { QueryClientProvider } from '@tanstack/react-query'
import { Platform } from 'nitro-ui-core'
import { CastButton } from 'nitro-ui-player'
import { View } from 'nitro-ui-renderer'
import CastDialog from '../../CastDialog'
import CastDialogScreen from '../../../screens/CastDialog'
import CastDialogHeaderRight from '../../../screens/CastDialog/header'
import Footer from '../../Player/components/footer'
import Icon from '../../Global/components/icon'
import { PlayerProvider } from '../../../providers/Player'
import { queryClient } from '../../../api/client'
import usePlayerStore from '../../../stores/player'
import { IS_FOSS_BUILD } from '../../../configs/config'
import { useCurrentCastDevice, useIsCasting } from '../../../stores/player/engine'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import i18n from '../../../i18n'
import {
	hasText,
	propsOfType,
	recognizerOfIcon,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const NO_DEVICES = 'Use the Cast button to pick a device'

function iconNames() {
	return propsOfType(Icon).map((props) => (props as { name: string }).name)
}

beforeEach(() => recordPresses())
afterEach(() => stopRecordingPresses())

describe('CastDialog', () => {
	it('shows the no-devices hint', async () => {
		expect(i18n.t('cast.noDevices')).toBe(NO_DEVICES)
		await render(
			<ThemeProvider>
				<CastDialog />
			</ThemeProvider>,
		)
		await waitFor(() => expect(hasText(NO_DEVICES)).toBe(true))
		expect(propsOfType(Icon)).toContainEqual(
			expect.objectContaining({ name: 'speaker-off', size: '10' }),
		)
	})

	it('renders inside the screen', async () => {
		await render(
			<ThemeProvider>
				<CastDialogScreen />
			</ThemeProvider>,
		)
		await waitFor(() => expect(hasText(NO_DEVICES)).toBe(true))
	})

	it('offers the audio route picker in the header on iOS only', async () => {
		await render(
			<ThemeProvider>
				<CastDialogHeaderRight />
			</ThemeProvider>,
		)
		if (Platform.OS === 'ios') {
			await waitFor(() => expect(iconNames()).toEqual(['cast-audio-variant']))
			expect(typeof recognizerOfIcon('cast-audio-variant').onLongPress).toBe('function')
		} else {
			expect(iconNames()).toEqual([])
		}
	})
})

describe('Cast state with no receiver', () => {
	it('the player footer keeps its Cast button', async () => {
		await render(
			<ThemeProvider>
				<QueryClientProvider client={queryClient}>
					<View layout={{ width: 400, height: 800 }}>
						<PlayerProvider>
							<Footer />
						</PlayerProvider>
					</View>
				</QueryClientProvider>
			</ThemeProvider>,
		)
		usePlayerStore.getState().setPlayerOpen(true)
		try {
			if (IS_FOSS_BUILD) {
				expect(propsOfType(CastButton)).toEqual([])
				return
			}
			await waitFor(() => expect(iconNames()).toContain('cast-audio'))
			expect(propsOfType(CastButton).at(-1)).toMatchObject({
				size: 28,
				hideWhenNoDevices: false,
			})
			expect(propsOfType(Icon)).toContainEqual(
				expect.objectContaining({ name: 'cast-audio', size: '7', color: 'color' }),
			)
			expect(propsOfType(View)).toContainEqual(
				expect.objectContaining({ accessibilityLabel: 'Cast' }),
			)
		} finally {
			usePlayerStore.getState().setPlayerOpen(false)
		}
	})

	it('the engine hooks report no cast device', async () => {
		const seen: { casting?: boolean; device?: string | null } = { device: null }
		function Probe() {
			const casting = useIsCasting()
			const device = useCurrentCastDevice()
			useEffect(() => {
				seen.casting = casting
				seen.device = device
			})
			return null
		}
		await render(<Probe />)
		await waitFor(() => expect(seen.casting).toBe(false))
		expect(seen.device).toBeUndefined()
	})
})
