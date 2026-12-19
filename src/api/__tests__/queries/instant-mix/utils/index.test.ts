import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { Api } from '@jellyfin/sdk'

let response: Promise<{ data: { Items?: unknown[] } }> = Promise.resolve({ data: { Items: [] } })
const getInstantMixFromItem = mock((..._args: unknown[]) => response)

mock.module('@jellyfin/sdk/lib/utils/api', () => ({
	getInstantMixApi: () => ({ getInstantMixFromItem }),
}))

const { fetchInstantMixFromItem } = await import('../../../../queries/instant-mix/utils')
const { default: InstantMixQueryKey } = await import('../../../../queries/instant-mix/keys')

const api = {} as Api
const user = { id: 'user-1', name: 'jerry', accessToken: 'token' }
const item = { Id: 'album-1' }
const signal = new AbortController().signal

beforeEach(() => {
	getInstantMixFromItem.mockClear()
	response = Promise.resolve({ data: { Items: [{ Id: 'a' }, { Id: 'b' }] } })
})

describe('fetchInstantMixFromItem', () => {
	it('requests 50 mix items with user data for the item', async () => {
		expect(await fetchInstantMixFromItem(api, user, item, signal)).toEqual([
			{ Id: 'a' },
			{ Id: 'b' },
		])
		expect(getInstantMixFromItem.mock.calls[0]).toEqual([
			{ itemId: 'album-1', userId: 'user-1', limit: 50, enableUserData: true },
			{ signal },
		])
	})

	it('resolves an empty list when the response has no items', async () => {
		response = Promise.resolve({ data: {} })
		expect(await fetchInstantMixFromItem(api, user, item)).toEqual([])
	})

	it('rejects without a client or user', async () => {
		await expect(fetchInstantMixFromItem(undefined, user, item)).rejects.toThrow(
			'Client not initialized',
		)
		await expect(fetchInstantMixFromItem(api, undefined, item)).rejects.toThrow(
			'User not initialized',
		)
		expect(getInstantMixFromItem).not.toHaveBeenCalled()
	})

	it('rejects with the request error', async () => {
		const error = new Error('Network Error')
		response = Promise.reject(error)
		const consoleError = console.error
		console.error = () => {}
		await expect(fetchInstantMixFromItem(api, user, item)).rejects.toBe(error)
		console.error = consoleError
	})
})

describe('InstantMixQueryKey', () => {
	it('keys the mix by item id', () => {
		expect(InstantMixQueryKey(item)).toEqual(['INSTANT_MIX', 'album-1'])
	})
})
