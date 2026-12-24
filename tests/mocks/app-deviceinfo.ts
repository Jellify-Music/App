import { mock } from 'bun:test'

export const getUniqueIdSync = () => 'device-id-1'
export const getDeviceNameSync = () => 'Test Phone'
export const getDisplayScaleSync = () => 3
export const getBundleId = () => 'com.cosmonautical.jellify.nitro'
export const getSdCardDirectorySync = mock((): string | undefined => undefined)
