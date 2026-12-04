import { createNetInfo } from './createNetInfo'
import { NetInfoMonitor } from './NetInfoMonitor.nitro'

export type {
	NetInfoChangeHandler,
	NetInfoConfiguration,
	NetInfoState,
	NetInfoSubscription,
} from './createNetInfo'
export type { NetInfoStateType } from './NetInfoStateType'

let monitor: NetInfoMonitor | undefined

const NetInfo = createNetInfo(() => (monitor ??= new NetInfoMonitor()))

export default NetInfo
