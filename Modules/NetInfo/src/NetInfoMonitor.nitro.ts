import { Android, iOS, type HybridObject } from 'nitro-core'
import type { NetInfoNativeState } from './NetInfoNativeState'

export * from '#nitro/NetInfoMonitor'

@iOS({ language: 'swift', implementation: { className: 'HybridNetInfoMonitor' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNetInfoMonitor' } })
export declare class NetInfoMonitor extends HybridObject {
	public constructor()
	configure(
		reachabilityLongTimeout: number,
		reachabilityShortTimeout: number,
		reachabilityRequestTimeout: number,
	): void
	start(listener: (state: NetInfoNativeState) => void): void
	stop(): void
}
