import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readOnlyHostedServer } from './support/hosted-server'

const ok = () => Promise.resolve(new Response('ok'))

function guarded() {
	const sent: string[] = []
	const reported: Error[] = []
	const fetch = readOnlyHostedServer(
		(input, init) => {
			sent.push(`${init?.method ?? 'GET'} ${String(input)}`)
			return ok()
		},
		(error) => reported.push(error),
	)
	return { fetch, sent, reported }
}

describe('read-only hosted server guard', () => {
	it('sends GET requests to the hosted server', async () => {
		const { fetch, sent, reported } = guarded()
		await fetch('https://jellyfin.jellify.app/Items?userId=u', {
			headers: { Authorization: 'MediaBrowser Token="t"' },
		})
		await fetch('https://jellyfin.jellify.app/System/Info/Public', { method: 'get' })
		expect(sent).toEqual([
			'GET https://jellyfin.jellify.app/Items?userId=u',
			'get https://jellyfin.jellify.app/System/Info/Public',
		])
		expect(reported).toEqual([])
	})

	it('rejects and reports every other method to the hosted server without sending it', async () => {
		const { fetch, sent, reported } = guarded()
		const requests: [string, string][] = [
			['POST', 'https://jellyfin.jellify.app/Sessions/Playing'],
			['post', 'https://jellyfin.jellify.app/Users/AuthenticateByName'],
			['DELETE', 'https://jellyfin.jellify.app/UserFavoriteItems/abc'],
			['POST', 'http://JELLYFIN.jellify.app:443/Playlists'],
			['HEAD', 'https://jellyfin.jellify.app'],
		]
		for (const [method, url] of requests) {
			const error = await fetch(url, { method }).catch((e: Error) => e)
			expect(error).toBeInstanceOf(Error)
			expect((error as Error).message).toBe(
				`${method.toUpperCase()} ${url}: harness tests must not write to jellyfin.jellify.app`,
			)
		}
		expect(sent).toEqual([])
		expect(reported).toHaveLength(requests.length)
	})

	it('reads the method of a Request', async () => {
		const { fetch, sent, reported } = guarded()
		const request = new Request('https://jellyfin.jellify.app/Sessions/Playing/Stopped', {
			method: 'POST',
		})
		await fetch(request).catch(() => undefined)
		expect(sent).toEqual([])
		expect(reported).toHaveLength(1)
	})

	it('leaves other servers alone', async () => {
		const { fetch, sent, reported } = guarded()
		await fetch('http://127.0.0.1:8096/Sessions/Playing', { method: 'POST' })
		await fetch(new URL('https://patrons.jellify.app/api/v1'), { method: 'POST' })
		await fetch('https://jellyfin.jellify.app.example.com/Sessions/Playing', { method: 'POST' })
		expect(sent).toHaveLength(3)
		expect(reported).toEqual([])
	})
})

describe('harness tests and the hosted server', () => {
	it('reach the hosted server only through the guarded support module', async () => {
		const pattern = new Bun.Glob('{src,Modules}/**/__tests__/**/*.{ts,tsx}')
		const root = join(import.meta.dir, '..', '..')
		const offenders: string[] = []
		for await (const file of pattern.scan(root)) {
			if (/\.test\.tsx?$/.test(file) || file.endsWith('support/hosted-server.ts')) continue
			if (readFileSync(join(root, file), 'utf8').includes('jellyfin.jellify.app'))
				offenders.push(file)
		}
		expect(offenders.sort()).toEqual([])
	})
})
