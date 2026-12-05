import { readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const TOKEN = '[0-9a-fA-F]{32}'
const PATTERNS = [
	new RegExp(`((?:api_key|ApiKey)=)${TOKEN}`, 'g'),
	new RegExp(`(Token=\\\\?"?)${TOKEN}`, 'g'),
	new RegExp(`(X-(?:Emby|MediaBrowser)-Token:\\s*)${TOKEN}`, 'gi'),
	new RegExp(`("AccessToken"\\s*:\\s*")${TOKEN}`, 'g'),
]
const TEXT = /\.(log|txt|json|jsonl|xml|yaml|yml|html|md)$/
const MAX_BYTES = 256 * 1024 * 1024

export function redactText(text: string) {
	return PATTERNS.reduce((out, pattern) => out.replace(pattern, '$1<redacted>'), text)
}

export function findTokens(text: string) {
	return PATTERNS.flatMap((pattern) => text.match(pattern) ?? [])
}

function textFiles(dir: string) {
	return [...new Bun.Glob('**/*').scanSync({ cwd: dir, dot: true })]
		.filter((relative) => TEXT.test(relative))
		.map((relative) => path.join(dir, relative))
		.filter((file) => statSync(file).size <= MAX_BYTES)
}

/** Device logs and Maestro debug output can contain Jellyfin tokens from URLs and headers. */
export function redactTree(dir: string) {
	for (const file of textFiles(dir)) {
		const text = readFileSync(file, 'utf8')
		const redacted = redactText(text)
		if (redacted !== text) writeFileSync(file, redacted)
	}
}

export function scanTree(dir: string) {
	return textFiles(dir).flatMap((file) =>
		findTokens(readFileSync(file, 'utf8')).map(
			(match) => `${file}: ${match.replace(/[0-9a-fA-F]{32}$/, '<token>')}`,
		),
	)
}

if (import.meta.main) {
	const dir = process.argv[2] ?? 'parity-out'
	const found = scanTree(dir)
	if (found.length > 0) {
		console.error(`Jellyfin tokens found in ${dir}:\n${found.join('\n')}`)
		process.exit(1)
	}
	console.log(`No Jellyfin tokens in ${dir}`)
}
