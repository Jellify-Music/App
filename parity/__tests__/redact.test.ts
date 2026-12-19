import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { findTokens, redactText, redactTree, scanTree } from '../redact'

const TOKEN = '0123456789abcdef0123456789abcdef'

describe('redactText', () => {
	it('redacts Jellyfin tokens in URLs, headers and JSON', () => {
		const text = [
			`GET /Audio/1/universal?UserId=u&api_key=${TOKEN}`,
			`/Items?ApiKey=${TOKEN.toUpperCase()}`,
			`Authorization: MediaBrowser Client="Jellify", Token="${TOKEN}"`,
			`"X-Emby-Authorization":"MediaBrowser Token=\\"${TOKEN}\\""`,
			`X-Emby-Token: ${TOKEN}`,
			`{"AccessToken": "${TOKEN}"}`,
		].join('\n')
		const redacted = redactText(text)
		expect(redacted).not.toContain(TOKEN)
		expect(redacted).not.toContain(TOKEN.toUpperCase())
		expect(findTokens(redacted)).toEqual([])
		expect(redacted).toContain('api_key=<redacted>')
		expect(redacted).toContain('Token="<redacted>"')
	})

	it('leaves item ids and unrelated tokens alone', () => {
		const text = `/Items/${TOKEN}/Images/Primary\nWe received a new APS Token: ${TOKEN}`
		expect(redactText(text)).toBe(text)
	})
})

describe('redactTree', () => {
	it('rewrites text files, hidden folders included, so the scan finds nothing', () => {
		const dir = mkdtempSync(path.join(tmpdir(), 'parity-redact-'))
		const log = path.join(dir, 'debug-output', '.maestro', 'device.log')
		mkdirSync(path.dirname(log), { recursive: true })
		writeFileSync(log, `stream?api_key=${TOKEN}`)
		expect(scanTree(dir)).toEqual([`${log}: api_key=<token>`])
		redactTree(dir)
		expect(readFileSync(log, 'utf8')).toBe('stream?api_key=<redacted>')
		expect(scanTree(dir)).toEqual([])
	})
})
