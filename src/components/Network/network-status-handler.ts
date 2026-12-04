import { networkStatusTypes } from './network-status-types'

type NetInfoSnapshot = { isConnected: boolean | null; isInternetReachable: boolean | null }

type Options = {
	isAndroid: boolean
	getLastStatus: () => networkStatusTypes | null
	setNetworkStatus: (status: networkStatusTypes | null) => void
}

export function createNetworkStatusHandler({
	isAndroid,
	getLastStatus,
	setNetworkStatus,
}: Options) {
	const changeNetworkStatus = () => {
		if (getLastStatus() !== networkStatusTypes.DISCONNECTED) {
			setNetworkStatus(null)
		}
	}

	const internetConnectionBack = () => {
		setNetworkStatus(networkStatusTypes.ONLINE)
		setTimeout(changeNetworkStatus, 3000)
	}

	return ({ isConnected, isInternetReachable }: NetInfoSnapshot) => {
		const isNetworkDisconnected = !(isConnected && (isAndroid ? isInternetReachable : true))

		if (isNetworkDisconnected) {
			setNetworkStatus(networkStatusTypes.DISCONNECTED)
		} else if (getLastStatus() === networkStatusTypes.DISCONNECTED) {
			internetConnectionBack()
		}
	}
}
