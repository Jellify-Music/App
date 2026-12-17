import { describe, expect, it, mock } from 'bun:test'
import { Platform } from 'nitro-ui-core'

let apiLevel = 0
mock.module('app-androidpermissions', () => ({
	AndroidPermissions: class {
		constructor() {
			if (Platform.OS !== 'android') throw new Error('AndroidPermissions is Android only')
		}
		getApiLevel() {
			return apiLevel
		}
	},
}))

let loads = 0
async function load(os: 'ios' | 'android', level: number) {
	Platform.OS = os
	apiLevel = level
	return import(`../../navigating/form-sheet?load=${loads++}`)
}

describe('form sheet presentation', () => {
	it('uses a form sheet sized to its content on iOS', async () => {
		const sheet = await load('ios', 0)
		expect(sheet.canUseFormSheet).toBe(true)
		expect(sheet.bottomSheetPresentation).toBe('formSheet')
		expect(sheet.bottomSheetOptions).toEqual({
			presentation: 'modal',
			sheetAllowedDetents: 'fitToContents',
			sheetGrabberVisible: true,
		})
		expect(sheet.modalOptions).toEqual({ presentation: 'modal' })
	})

	it('uses a form sheet without a grabber, header or corners on Android 15 and later', async () => {
		const sheet = await load('android', 35)
		expect(sheet.bottomSheetPresentation).toBe('formSheet')
		expect(sheet.bottomSheetOptions).toEqual({
			presentation: 'modal',
			sheetAllowedDetents: 'fitToContents',
			sheetGrabberVisible: false,
			sheetCornerRadius: 0,
			headerShown: false,
		})
		expect(sheet.modalOptions).toEqual({ presentation: 'card' })
	})

	it('uses a full screen page below Android 15', async () => {
		const sheet = await load('android', 34)
		expect(sheet.canUseFormSheet).toBe(false)
		expect(sheet.bottomSheetPresentation).toBe('modal')
		expect(sheet.bottomSheetOptions).toEqual({ presentation: 'card' })
	})
})
