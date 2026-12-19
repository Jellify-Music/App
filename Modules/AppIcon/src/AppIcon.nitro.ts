import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/AppIcon'

@iOS({ language: 'swift', implementation: { className: 'HybridAppIcon' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridAppIcon' } })
export declare class AppIcon extends HybridObject {
	public constructor()
	getActiveIcon(): Promise<string>
	setIcon(name: string): Promise<void>
}
