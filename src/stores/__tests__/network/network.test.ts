import { describe, expect, test } from 'bun:test'
import { networkStatusTypes } from '../../../components/Network/network-status-types'
import { useNetworkStore } from '../../network'

describe('network store', () => {
	test('starts null and stores the status', () => {
		expect(useNetworkStore.getState().networkStatus).toBeNull()
		useNetworkStore.getState().setNetworkStatus(networkStatusTypes.DISCONNECTED)
		expect(useNetworkStore.getState().networkStatus).toBe(networkStatusTypes.DISCONNECTED)
		useNetworkStore.getState().setNetworkStatus(null)
		expect(useNetworkStore.getState().networkStatus).toBeNull()
	})
})
