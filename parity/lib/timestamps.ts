import { readFileSync } from 'node:fs'
import path from 'node:path'

export type Stamp = { video: string; seconds: number }

type Entry = {
	command?: {
		startRecordingCommand?: { path?: string }
		stopRecordingCommand?: unknown
		takeScreenshotCommand?: { path?: string }
	}
	metadata?: { status?: string; timestamp?: number }
}

const time = (entry: Entry) => entry.metadata?.timestamp ?? 0

/**
 * Seconds into the recording at which each screenshot was taken, from Maestro's per-command
 * timestamps. Keys are `<area>/<name>#<occurrence>`, numbered in execution order like the captures.
 */
export function stampsFromCommands(
	files: readonly { entries: Entry[]; dir: string }[],
	videoFor: (dir: string, name: string) => string | null,
) {
	const stamps = new Map<string, Stamp>()
	const occurrences = new Map<string, number>()
	const ordered = files
		.map((file) => ({ ...file, entries: [...file.entries].sort((a, b) => time(a) - time(b)) }))
		.sort((a, b) => time(a.entries[0] ?? {}) - time(b.entries[0] ?? {}))
	for (const { entries, dir } of ordered) {
		let recording: { video: string | null; start: number } | null = null
		for (const entry of entries) {
			const { command } = entry
			if (command?.startRecordingCommand)
				recording = {
					video: videoFor(dir, command.startRecordingCommand.path ?? ''),
					start: time(entry),
				}
			else if (command?.stopRecordingCommand) recording = null
			else if (command?.takeScreenshotCommand?.path && entry.metadata?.status !== 'FAILED') {
				const name = command.takeScreenshotCommand.path
					.replace(/^screenshots\//, '')
					.replace(/\.png$/, '')
				const occurrence = (occurrences.get(name) ?? 0) + 1
				occurrences.set(name, occurrence)
				if (recording?.video)
					stamps.set(`${name}#${occurrence}`, {
						video: recording.video,
						seconds: Math.max(0, (time(entry) - recording.start) / 1000),
					})
			}
		}
	}
	return stamps
}

/** Reads the Maestro command logs and recordings under one run folder. */
export function readStamps(dir: string, relativeTo: string) {
	const glob = (pattern: string) =>
		[...new Bun.Glob(pattern).scanSync({ cwd: dir, dot: true })].sort()
	const videos = glob('**/*.mp4')
	const files = glob('**/commands*.json').flatMap((relative) => {
		try {
			const entries = JSON.parse(readFileSync(path.join(dir, relative), 'utf8')) as Entry[]
			return Array.isArray(entries) ? [{ entries, dir: path.dirname(relative) }] : []
		} catch {
			return []
		}
	})
	const videoFor = (folder: string, name: string) => {
		const base = `${path.basename(name)}.mp4`
		const found =
			videos.find((v) => path.dirname(v) === folder && path.basename(v) === base) ??
			videos.find((v) => path.basename(v) === base)
		return found ? path.join(path.relative(relativeTo, dir), found) : null
	}
	return stampsFromCommands(files, videoFor)
}

export const formatSeconds = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
