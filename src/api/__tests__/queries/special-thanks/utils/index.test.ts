import { afterEach, describe, expect, it, mock } from 'bun:test'
import fetchSpecialThanks from '../../../../queries/special-thanks/utils'

const originalFetch = globalThis.fetch

function stubFetch(response: Response) {
	const stub = mock(async (_url: string, _init?: RequestInit) => response)
	globalThis.fetch = stub as unknown as typeof fetch
	return stub
}

afterEach(() => {
	globalThis.fetch = originalFetch
})

describe('fetchSpecialThanks', () => {
	it('requests the special thanks endpoint with the abort signal', async () => {
		const people = [{ fullName: 'Ritesh Shukla' }, { fullName: '@skribe' }]
		const stub = stubFetch(new Response(JSON.stringify(people)))
		const { signal } = new AbortController()

		expect(await fetchSpecialThanks(signal)).toEqual(people)
		expect(stub).toHaveBeenCalledWith('https://patrons.jellify.app/api/v1/special-thanks', {
			signal,
		})
	})

	it('throws with the status when the request fails', async () => {
		stubFetch(new Response('', { status: 404 }))
		await expect(fetchSpecialThanks()).rejects.toThrow('Request failed with status 404')
	})
})
