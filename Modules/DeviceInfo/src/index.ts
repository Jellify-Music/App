import { DeviceInfo } from './DeviceInfo.nitro'

const deviceInfo = new DeviceInfo()

export const getUniqueIdSync = (): string => deviceInfo.getUniqueId()

export const getDeviceNameSync = (): string => deviceInfo.getDeviceName()

export const getDisplayScaleSync = (): number => deviceInfo.getDisplayScale()

export const getBundleId = (): string => deviceInfo.getBundleId()
