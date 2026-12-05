import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import upstream from './upstream.json'

export type Lock = { sha: string; files: Record<string, string> }

const root = path.resolve(import.meta.dir, '..')
export const LOCK_PATH = path.join(import.meta.dir, 'maestro.lock.json')

const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

export function hashTree(dir: string) {
	const files: Record<string, string> = {}
	const base = path.dirname(dir)
	for (const relative of [...new Bun.Glob('**/*').scanSync({ cwd: dir, dot: true })].sort()) {
		const file = path.join(dir, relative)
		files[path.relative(base, file)] = sha256(readFileSync(file))
	}
	return files
}

/** Every difference between two file hash maps, as `path: reason` lines. */
export function compareTrees(expected: Record<string, string>, actual: Record<string, string>) {
	const problems: string[] = []
	for (const file of Object.keys(expected).sort()) {
		if (!(file in actual)) problems.push(`${file}: missing`)
		else if (actual[file] !== expected[file]) problems.push(`${file}: edited`)
	}
	for (const file of Object.keys(actual).sort())
		if (!(file in expected)) problems.push(`${file}: not in upstream`)
	return problems
}

async function git(checkout: string, ...args: string[]) {
	const child = Bun.spawn(['git', '-C', checkout, ...args], { stdout: 'pipe', stderr: 'inherit' })
	const bytes = new Uint8Array(await new Response(child.stdout).arrayBuffer())
	if ((await child.exited) !== 0) throw new Error(`git ${args.join(' ')} failed in ${checkout}`)
	return bytes
}

async function upstreamFiles(checkout: string, sha: string) {
	const names = new TextDecoder()
		.decode(await git(checkout, 'ls-tree', '-r', '--name-only', sha, 'maestro'))
		.split('\n')
		.filter(Boolean)
	const files = new Map<string, Uint8Array>()
	for (const name of names) files.set(name, await git(checkout, 'show', `${sha}:${name}`))
	return files
}

if (import.meta.main) {
	const { values } = parseArgs({
		options: { from: { type: 'string' }, check: { type: 'boolean', default: false } },
	})
	const target = path.join(root, 'maestro')
	const lock: Lock | null = existsSync(LOCK_PATH)
		? JSON.parse(readFileSync(LOCK_PATH, 'utf8'))
		: null
	if (values.check) {
		const problems: string[] = []
		if (!lock) problems.push(`${path.relative(root, LOCK_PATH)}: missing`)
		else if (lock.sha !== upstream.sha)
			problems.push(
				`maestro.lock.json is for ${lock.sha}, parity/upstream.json pins ${upstream.sha}`,
			)
		else problems.push(...compareTrees(lock.files, hashTree(target)))
		if (values.from) {
			const files = await upstreamFiles(values.from, upstream.sha)
			const expected = Object.fromEntries(
				[...files].map(([name, bytes]) => [name, sha256(bytes)]),
			)
			problems.push(...compareTrees(expected, hashTree(target)).map((p) => `upstream ${p}`))
		}
		if (problems.length > 0) {
			console.error(
				`maestro/ differs from upstream ${upstream.sha}. Fix the app instead of the flows, and refresh with bun parity/sync-maestro.ts --from <upstream checkout>:\n${problems.join('\n')}`,
			)
			process.exit(1)
		}
		console.log(`maestro/ matches upstream ${upstream.sha}`)
	} else {
		if (!values.from) {
			console.error(
				'Usage: bun parity/sync-maestro.ts --from <upstream checkout> | --check [--from <checkout>]',
			)
			process.exit(2)
		}
		const files = await upstreamFiles(values.from, upstream.sha)
		rmSync(target, { recursive: true, force: true })
		for (const [name, bytes] of files) {
			const file = path.join(root, name)
			mkdirSync(path.dirname(file), { recursive: true })
			writeFileSync(file, bytes)
		}
		const next: Lock = { sha: upstream.sha, files: hashTree(target) }
		writeFileSync(LOCK_PATH, `${JSON.stringify(next, null, '\t')}\n`)
		console.log(`Copied ${files.size} files from ${upstream.repo}@${upstream.sha}`)
	}
}
