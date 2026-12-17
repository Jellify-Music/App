import { describe, expect, it } from 'bun:test'
import { useAutoStore } from '../../auto'

describe('useAutoStore', () => {
	it('starts disconnected', () => {
		expect(useAutoStore.getState().isConnected).toBe(false)
	})

	it('records the car connection', () => {
		useAutoStore.getState().setIsConnected(true)
		expect(useAutoStore.getState().isConnected).toBe(true)
		useAutoStore.getState().setIsConnected(false)
		expect(useAutoStore.getState().isConnected).toBe(false)
	})
})
