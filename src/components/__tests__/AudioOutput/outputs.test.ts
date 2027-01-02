import { describe, expect, it } from 'bun:test'
import { describeAndroidDevice, describeIosOutput } from '../../AudioOutput/outputs'

describe('audio output descriptions', () => {
	it('marks only the phone speaker as built in on Android', () => {
		expect(describeAndroidDevice({ type: 2 })).toEqual({ icon: 'cellphone', isBuiltIn: true })
		for (const type of [3, 4, 8, 9, 11, 22, 23, 26, 27])
			expect(describeAndroidDevice({ type }).isBuiltIn).toBe(false)
	})

	it('picks an icon per kind of Android device', () => {
		expect(describeAndroidDevice({ type: 4 }).icon).toBe('headphones')
		expect(describeAndroidDevice({ type: 8 }).icon).toBe('bluetooth')
		expect(describeAndroidDevice({ type: 22 }).icon).toBe('usb')
		expect(describeAndroidDevice({ type: 9 }).icon).toBe('television')
	})

	it('names AirPlay and Bluetooth outputs after themselves on iOS', () => {
		expect(describeIosOutput('built_in_speaker')).toEqual({
			icon: 'cellphone',
			isBuiltIn: true,
		})
		expect(describeIosOutput('airplay')).toEqual({
			icon: 'cast-audio-variant',
			isBuiltIn: false,
		})
		expect(describeIosOutput('bluetooth').isBuiltIn).toBe(false)
	})
})
