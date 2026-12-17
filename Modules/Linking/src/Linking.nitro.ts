import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/Linking'

/**
 * Opens URLs in the app that handles them. `nitro-ui-core` 0.4.0 had this API and 0.5.0 removed it,
 * so the app keeps its own copy of that implementation.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridLinking' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridLinking' } })
export declare class Linking extends HybridObject {
	static openURL(url: string): Promise<void>
}
