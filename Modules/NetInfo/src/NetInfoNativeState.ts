import type { NetInfoStateType } from './NetInfoStateType'

export interface NetInfoNativeState {
	type: NetInfoStateType
	isConnected: boolean
	isInternetReachable?: boolean
}
