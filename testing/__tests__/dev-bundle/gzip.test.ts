import { afterAll, beforeAll, describe, expect, it } from 'bun:test'
import { realpathSync } from 'node:fs'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

const root = resolve(import.meta.dir, '../../..')
const bundler = dirname(
	createRequire(
		join(realpathSync(join(root, 'node_modules/nitro-ui-cli')), 'package.json'),
	).resolve('nitro-ui-bundler/package.json'),
)
const DEV_PORT = 8493
const harnessPackage = 'nitro-ui-harness/host'

type HarnessServer = { url: string; stop(): Promise<void> }
type StartHarnessServer = (options: {
	root: string
	entry: string
	platform: 'android'
	files: { id: string; path: string }[]
	reactCompiler: boolean
	plugins: []
}) => Promise<HarnessServer>

async function fetchApp(url: string, acceptEncoding: string) {
	return fetch(url, { headers: { 'Accept-Encoding': acceptEncoding }, decompress: false })
}

describe('Debug bundle compression', () => {
	let harness: HarnessServer
	let folder: string
	let dev: Bun.Subprocess

	beforeAll(async () => {
		folder = await mkdtemp(join(tmpdir(), 'nitro-gzip-'))
		const test = join(folder, 'sample.harness.ts')
		await writeFile(test, 'export {}\n')
		const entry = join(folder, 'index.ts')
		await writeFile(entry, "console.log('entry')\n")
		const { startHarnessServer } = (await import(harnessPackage)) as {
			startHarnessServer: StartHarnessServer
		}
		harness = await startHarnessServer({
			root: folder,
			entry,
			platform: 'android',
			files: [{ id: 'sample.harness.ts', path: test }],
			reactCompiler: false,
			plugins: [],
		})
		dev = Bun.spawn(
			[
				process.execPath,
				join(bundler, 'src/dev.ts'),
				entry,
				'--ios-project',
				join(folder, 'x.xcodeproj'),
				'--ios-scheme',
				'x',
				'--react-compiler',
				'false',
				'--root',
				folder,
				'--plugins',
				'[]',
			],
			{
				cwd: folder,
				stdin: 'pipe',
				stdout: 'ignore',
				stderr: 'ignore',
				env: { ...process.env, NITRO_DEV_SERVER_URL: `http://localhost:${DEV_PORT}` },
			},
		)
		for (let i = 0; i < 100; i++) {
			const ready = await fetch(`http://localhost:${DEV_PORT}/client.js`).then(
				(response) => response.ok,
				() => false,
			)
			if (ready) return
			await Bun.sleep(200)
		}
	}, 60_000)

	afterAll(async () => {
		dev.kill()
		await harness.stop()
	})

	it('sends the dev server bundle gzipped when the app accepts it', async () => {
		const url = `http://localhost:${DEV_PORT}/app.js?platform=android`
		const plain = await fetchApp(url, 'identity')
		const zipped = await fetchApp(url, 'gzip')
		expect(plain.headers.get('Content-Encoding')).toBeNull()
		expect(zipped.headers.get('Content-Encoding')).toBe('gzip')
		const source = await plain.text()
		expect(Bun.gunzipSync(new Uint8Array(await zipped.arrayBuffer()))).toEqual(
			new TextEncoder().encode(source),
		)
	}, 60_000)

	it('sends the harness bundle gzipped when the app accepts it', async () => {
		const url = `${harness.url}/app.js?platform=android`
		const plain = await fetchApp(url, 'identity')
		const zipped = await fetchApp(url, 'gzip')
		expect(plain.headers.get('Content-Encoding')).toBeNull()
		expect(zipped.headers.get('Content-Encoding')).toBe('gzip')
		const source = await plain.text()
		expect(Bun.gunzipSync(new Uint8Array(await zipped.arrayBuffer()))).toEqual(
			new TextEncoder().encode(source),
		)
	}, 60_000)
})
