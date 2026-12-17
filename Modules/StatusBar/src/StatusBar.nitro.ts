import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/StatusBar'

export type StatusBarStyleName = 'default' | 'light' | 'dark'

@iOS({ language: 'swift', implementation: { className: 'HybridStatusBar' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridStatusBar' } })
export declare class StatusBar extends HybridObject {
	public constructor()
	setStyle(style: StatusBarStyleName): void
	getStyle(): StatusBarStyleName
	setModalOpen(open: boolean): void
	getModalCount(): number
	isDarkContent(): boolean
}
