import { afterEach, describe, expect, it, mock } from 'bun:test'
import fetchPatrons from '../../../../queries/patrons/utils'

const originalFetch = globalThis.fetch

function stubFetch(response: Response) {
	const stub = mock(async (_url: string, _init?: RequestInit) => response)
	globalThis.fetch = stub as unknown as typeof fetch
	return stub
}

afterEach(() => {
	globalThis.fetch = originalFetch
})

describe('fetchPatrons', () => {
	it('requests the patrons endpoint with the abort signal', async () => {
		const patrons = [{ fullName: 'Zed' }, { fullName: 'Amy', url: 'https://a.b' }]
		const stub = stubFetch(new Response(JSON.stringify(patrons)))
		const { signal } = new AbortController()

		expect(await fetchPatrons(signal)).toEqual(patrons)
		expect(stub).toHaveBeenCalledWith('https://patrons.jellify.app/api/v1/patrons', {
			signal,
		})
	})

	it('throws with the status when the request fails', async () => {
		stubFetch(new Response('nope', { status: 503 }))
		await expect(fetchPatrons()).rejects.toThrow('Request failed with status 503')
	})
})
