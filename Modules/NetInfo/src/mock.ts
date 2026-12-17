import type { NetInfoState } from './createNetInfo'

const state: NetInfoState = { type: 'wifi', isConnected: true, isInternetReachable: true }

const NetInfoMock = {
	configure: () => {},
	addEventListener: (listener: (state: NetInfoState) => void) => {
		listener(state)
		return () => {}
	},
	fetch: () => Promise.resolve(state),
}

export default NetInfoMock
