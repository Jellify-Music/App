import { beforeEach, describe, expect, it } from 'bun:test'
import { Settings } from 'app-hapticpresets'

const { storage } = await import('../../../../constants/storage')
const { useAppSettingsStore, getSendMetricsSetting } = await import('../../../settings/app/index')

const initial = useAppSettingsStore.getState()
const enableHaptics = Settings.enableHaptics as ReturnType<typeof import('bun:test').mock>

beforeEach(() => {
	useAppSettingsStore.setState(initial, true)
	storage.clearAll()
	enableHaptics.mockClear()
})

describe('app settings store', () => {
	it('has the upstream defaults', () => {
		const state = useAppSettingsStore.getState()
		expect(state).toMatchObject({
			sendMetrics: false,
			hideRunTimes: false,
			reducedHaptics: false,
			theme: 'system',
			hideItemIndicators: false,
			colorPreset: 'haze',
			language: 'system',
		})
	})

	it('persists under app-settings-storage at version 1', () => {
		useAppSettingsStore.getState().setSendMetrics(true)
		const persisted = JSON.parse(storage.getString('app-settings-storage')!)
		expect(persisted.version).toBe(1)
		expect(persisted.state.sendMetrics).toBe(true)
		expect(getSendMetricsSetting()).toBe(true)
	})

	it('sets each value through its setter', () => {
		const s = useAppSettingsStore.getState()
		s.setHideRunTimes(true)
		s.setTheme('oled')
		s.setHideItemIndicators(true)
		s.setColorPreset('ocean')
		expect(useAppSettingsStore.getState()).toMatchObject({
			hideRunTimes: true,
			theme: 'oled',
			hideItemIndicators: true,
			colorPreset: 'ocean',
		})
	})

	it('toggles the haptics engine when reducedHaptics changes', () => {
		useAppSettingsStore.getState().setReducedHaptics(true)
		expect(enableHaptics).toHaveBeenLastCalledWith(false)
		expect(useAppSettingsStore.getState().reducedHaptics).toBe(true)
		useAppSettingsStore.getState().setReducedHaptics(false)
		expect(enableHaptics).toHaveBeenLastCalledWith(true)
	})

	it('enables haptics on rehydrate from the pre-hydration state', () => {
		const { onRehydrateStorage } = useAppSettingsStore.persist.getOptions()
		onRehydrateStorage!({ reducedHaptics: false } as never)
		expect(enableHaptics).toHaveBeenLastCalledWith(true)
	})
})

describe('app settings persist migration', () => {
	const migrate = useAppSettingsStore.persist.getOptions().migrate!

	it("renames the 'purple' color preset to 'haze'", async () => {
		const migrated = await migrate({ colorPreset: 'purple', theme: 'dark' }, 0)
		expect(migrated).toMatchObject({ colorPreset: 'haze', theme: 'dark' })
	})

	it('leaves other color presets untouched', async () => {
		const migrated = await migrate({ colorPreset: 'ocean' }, 0)
		expect(migrated).toMatchObject({ colorPreset: 'ocean' })
	})
})
