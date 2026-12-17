import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/AndroidPermissions'

@iOS({ language: 'swift', implementation: { className: 'HybridAndroidPermissions' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridAndroidPermissions' } })
export declare class AndroidPermissions extends HybridObject {
	public constructor()
	getApiLevel(): number
	request(permission: string): Promise<boolean>
}
