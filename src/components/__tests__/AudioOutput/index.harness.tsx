import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { QueryClientProvider } from '@tanstack/react-query'
import { Platform } from 'nitro-ui-core'
import { AudioDevices, Cast } from 'nitro-ui-player'
import { View } from 'nitro-ui-renderer'
import AudioOutputSheet from '../../AudioOutput'
import Footer from '../../Player/components/footer'
import { queryClient } from '../../../api/client'
import { IS_FOSS_BUILD } from '../../../configs/config'
import { PlayerProvider } from '../../../providers/Player'
import usePlayerStore from '../../../stores/player'
import useAudioOutputSheetStore, { closeAudioOutputSheet } from '../../../stores/audio-output'
import { useCurrentCastDevice, useIsCasting } from '../../../stores/player/engine'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import {
	hasText,
	pressNested,
	recognizerOfIcon,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

beforeEach(() => recordPresses())
afterEach(() => {
	stopRecordingPresses()
	closeAudioOutputSheet()
	usePlayerStore.getState().setPlayerOpen(false)
})

describe('AudioOutputSheet', () => {
	it('lists this device, and Cast only in builds that have it', async () => {
		await render(
			<ThemeProvider>
				<AudioOutputSheet />
			</ThemeProvider>,
		)
		await waitFor(() => expect(hasText('This Device')).toBe(true))
		expect(hasText('AirPlay & Bluetooth')).toBe(Platform.OS === 'ios')
		expect(hasText('Google Cast')).toBe(!IS_FOSS_BUILD)
		expect(hasText('Stop Casting')).toBe(false)
	})
})

describe('native outputs', () => {
	it('report where audio plays', () => {
		if (Platform.OS === 'ios') {
			expect(AudioDevices.getCurrentOutputs()[0]?.name).toBeTruthy()
			return
		}
		const devices = AudioDevices!.getAudioDevices()
		expect(devices.length).toBeGreaterThan(0)
		expect(devices.filter((device) => device.isActive)).toHaveLength(1)
	})

	it('switch to a listed device and reject an unknown one on Android', async () => {
		if (Platform.OS !== 'android') return
		await AudioDevices!.setAudioDevice(AudioDevices!.getAudioDevices()[0]!.id)
		let rejected = false
		await AudioDevices!.setAudioDevice(-1).catch(() => {
			rejected = true
		})
		expect(rejected).toBe(true)
	})

	it('scan for Cast devices and ignore an unknown id', () => {
		Cast.startCastDiscovery()
		expect(Array.isArray(Cast.getCastDevices())).toBe(true)
		Cast.connectToCastDevice('unknown')
		Cast.stopCastDiscovery()
		expect(Cast.isCasting()).toBe(false)
	})
})

describe('with no Cast session', () => {
	it('the player footer opens the sheet', async () => {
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
		await waitFor(() => expect(() => recognizerOfIcon('speaker-wireless')).not.toThrow())
		pressNested(recognizerOfIcon('speaker-wireless'))
		expect(useAudioOutputSheetStore.getState().isOpen).toBe(true)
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
		expect(useAudioOutputSheetStore.getState().isOpen).toBe(false)
	})
})
