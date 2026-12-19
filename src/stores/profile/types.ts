import type { DeviceProfile } from '@jellyfin/sdk/lib/generated-client'
import type { StoreApi } from 'zustand'

export type DeviceProfileStore = {
	deviceProfile: DeviceProfile
	setDeviceProfile: (data: DeviceProfile) => void
}

export type SetDeviceProfileStore = StoreApi<DeviceProfileStore>['setState']
