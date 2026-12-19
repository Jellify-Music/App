import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/ImageCache'

@iOS({ language: 'swift', implementation: { className: 'HybridImageCache' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridImageCache' } })
export declare class ImageCache extends HybridObject {
	public constructor()
	read(key: string): Promise<ArrayBuffer | undefined>
	write(key: string, data: ArrayBuffer): Promise<void>
	getSize(): Promise<number>
	getSizeLimit(): Promise<number>
	clear(): Promise<void>
}
