import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const SCREENSHOT = /(?:^|\/)screenshots\/([^/]+\/[^/]+)\.png$/
const IGNORED = /^captures\//
const RUN_FOLDER = /\.maestro\/tests\/[^/]+\/[^/]+\//

/** Maestro creates the file before writing it; a PNG is complete once it ends with IEND. */
export function isCompletePng(bytes: Uint8Array) {
	return (
		bytes.length >= 12 &&
		new TextDecoder().decode(bytes.subarray(bytes.length - 8, bytes.length - 4)) === 'IEND'
	)
}

/**
 * Subflows reached from several flows overwrite their screenshot, so every capture is copied to
 * `captures/<area>/<name>/<n>.png` each time a complete PNG is written there. Maestro may
 * write a screenshot under more than one folder; only the first folder seen for a name counts, with
 * Maestro's per-run `tests/<time>/<flow>/` folder treated as one so a continuation run adds to it.
 */
export function watchScreenshots(dir: string, intervalMs = 300) {
	const glob = new Bun.Glob('**/*.png')
	const copied = new Map<string, string>()
	const occurrences = new Map<string, number>()
	const sources = new Map<string, string>()
	const scan = () => {
		for (const relative of [...glob.scanSync({ cwd: dir, dot: true })].sort()) {
			const match = relative.match(SCREENSHOT)
			if (!match || IGNORED.test(relative)) continue
			const name = match[1]!
			const source = relative.slice(0, match.index).replace(RUN_FOLDER, '.maestro/tests/')
			if ((sources.get(name) ?? source) !== source) continue
			const file = path.join(dir, relative)
			let signature: string
			let bytes: Uint8Array
			try {
				const stat = statSync(file)
				signature = `${stat.mtimeMs}:${stat.size}`
				if (copied.get(relative) === signature) continue
				bytes = readFileSync(file)
			} catch {
				continue
			}
			if (!isCompletePng(bytes)) continue
			copied.set(relative, signature)
			sources.set(name, source)
			const occurrence = (occurrences.get(name) ?? 0) + 1
			occurrences.set(name, occurrence)
			const target = path.join(dir, 'captures', name, `${occurrence}.png`)
			mkdirSync(path.dirname(target), { recursive: true })
			writeFileSync(target, bytes)
		}
	}
	const timer = setInterval(scan, intervalMs)
	return () => {
		clearInterval(timer)
		scan()
		return [...occurrences.values()].reduce((sum, n) => sum + n, 0)
	}
}
