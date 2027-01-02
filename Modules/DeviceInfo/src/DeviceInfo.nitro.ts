import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/DeviceInfo'

@iOS({ language: 'swift', implementation: { className: 'HybridDeviceInfo' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridDeviceInfo' } })
export declare class DeviceInfo extends HybridObject {
	public constructor()
	getUniqueId(): string
	getDeviceName(): string
	getDisplayScale(): number
	getBundleId(): string
	getSdCardDirectory(): string | undefined
}
