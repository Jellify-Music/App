import { DeviceInfo } from './DeviceInfo.nitro'

const deviceInfo = new DeviceInfo()

export const getUniqueIdSync = (): string => deviceInfo.getUniqueId()

export const getDeviceNameSync = (): string => deviceInfo.getDeviceName()

export const getDisplayScaleSync = (): number => deviceInfo.getDisplayScale()

export const getBundleId = (): string => deviceInfo.getBundleId()

/** The app's own folder on a mounted SD card; undefined without one, and always on iOS. */
export const getSdCardDirectorySync = (): string | undefined => deviceInfo.getSdCardDirectory()
