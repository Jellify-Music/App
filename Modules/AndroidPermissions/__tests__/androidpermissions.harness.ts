import { Platform } from 'nitro-ui-core'
import { describe, expect, it } from 'nitro-ui-harness'
import { AndroidPermissions } from '../src'

const permissions = new AndroidPermissions()

describe('AndroidPermissions', () => {
	it('reports the Android API level and 0 on iOS', () => {
		const level = permissions.getApiLevel()
		if (Platform.OS === 'android') expect(level).toBeGreaterThan(0)
		else expect(level).toBe(0)
	})

	it('resolves true for a permission that is already granted', async () => {
		await expect(permissions.request('android.permission.INTERNET')).resolves.toBe(true)
	})
})
