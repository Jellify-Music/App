import { createHash } from 'node:crypto'

const port = Number(process.env.PORT ?? 8091)
const start = Date.now().toString(36)
let runs = 0
let run = `${start}-${runs}`
const filler = 'function filler(){return "ota bundle"}\n'.repeat(4000)
const bundles = ['main.js', 'main.hbc']

function bundleBytes(version: string) {
	return new TextEncoder().encode(`// ${version}\n${filler}`)
}

function crc32(data: Uint8Array) {
	return Bun.hash.crc32(data) >>> 0
}

function zip(entries: { name: string; data: Uint8Array }[]) {
	const parts: Uint8Array[] = []
	const central: Uint8Array[] = []
	let offset = 0
	for (const { name, data } of entries) {
		const nameBytes = new TextEncoder().encode(name)
		const header = new DataView(new ArrayBuffer(30))
		header.setUint32(0, 0x04034b50, true)
		header.setUint16(4, 20, true)
		header.setUint32(14, crc32(data), true)
		header.setUint32(18, data.length, true)
		header.setUint32(22, data.length, true)
		header.setUint16(26, nameBytes.length, true)
		const entry = new DataView(new ArrayBuffer(46))
		entry.setUint32(0, 0x02014b50, true)
		entry.setUint16(4, 20, true)
		entry.setUint16(6, 20, true)
		entry.setUint32(16, crc32(data), true)
		entry.setUint32(20, data.length, true)
		entry.setUint32(24, data.length, true)
		entry.setUint16(28, nameBytes.length, true)
		entry.setUint32(42, offset, true)
		parts.push(new Uint8Array(header.buffer), nameBytes, data)
		central.push(new Uint8Array(entry.buffer), nameBytes)
		offset += 30 + nameBytes.length + data.length
	}
	const directory = Buffer.concat(central)
	const end = new DataView(new ArrayBuffer(22))
	end.setUint32(0, 0x06054b50, true)
	end.setUint16(8, entries.length, true)
	end.setUint16(10, entries.length, true)
	end.setUint32(12, directory.length, true)
	end.setUint32(16, offset, true)
	return Buffer.concat([...parts, directory, new Uint8Array(end.buffer)])
}

function deflateZip(entries: { name: string; data: Uint8Array }[]) {
	const dir = `${process.env.TMPDIR ?? '/tmp'}/ota-fixture-${run}-${Math.random().toString(36).slice(2)}`
	Bun.spawnSync(['mkdir', '-p', dir])
	for (const { name, data } of entries) {
		const path = `${dir}/${name}`
		Bun.spawnSync(['mkdir', '-p', path.slice(0, path.lastIndexOf('/'))])
		Bun.write(path, data)
	}
	const archive = `${dir}.zip`
	Bun.spawnSync(['zip', '-q', '-r', archive, '.'], { cwd: dir })
	return Bun.file(archive)
}

function patch(from: Uint8Array, to: Uint8Array) {
	const header = Buffer.alloc(84)
	header.write('NITROBSD', 0, 'ascii')
	header.writeInt32LE(12, 8)
	header.writeInt32LE(0, 12)
	header.writeInt32LE(to.length, 16)
	createHash('sha256').update(from).digest().copy(header, 20)
	createHash('sha256').update(to).digest().copy(header, 52)
	const control = Buffer.alloc(12)
	control.writeInt32LE(0, 0)
	control.writeInt32LE(to.length, 4)
	control.writeInt32LE(0, 8)
	return Buffer.concat([header, control, to])
}

const version = (name: string) => `${name}-${run}`
const manifest = (name: string) =>
	new TextEncoder().encode(JSON.stringify({ version: version(name) }))

function release(name: string, folder?: string) {
	const prefix = folder ? `${folder}/` : ''
	return [
		...bundles.map((bundle) => ({
			name: `${prefix}${bundle}`,
			data: bundleBytes(version(name)),
		})),
		{ name: `${prefix}ota.version.json`, data: manifest(name) },
	]
}

function patchRelease() {
	return [
		...bundles.map((bundle) => ({
			name: `repo-main/${bundle}.patch`,
			data: patch(bundleBytes(version('v1')), bundleBytes(version('v2'))),
		})),
		{ name: 'repo-main/ota.version.json', data: manifest('v2') },
	]
}

const routes: Record<string, () => Response> = {
	'/v1.zip': () => new Response(deflateZip(release('v1', 'repo-main'))),
	'/v2.zip': () => new Response(deflateZip(release('v2', 'repo-main'))),
	'/v3.zip': () => new Response(deflateZip(release('v3', 'repo-main'))),
	'/flat.zip': () => new Response(zip(release('flat'))),
	'/v2-patch.zip': () => new Response(zip(patchRelease())),
	'/nobundle.zip': () =>
		new Response(zip([{ name: 'repo-main/ota.version.json', data: manifest('nobundle') }])),
	'/evil.zip': () =>
		new Response(zip([...release('evil'), { name: '../evil.txt', data: bundleBytes('evil') }])),
	'/ota.version.json': () =>
		Response.json({ version: version('v2'), patches: { [version('v1')]: 'v2-patch.zip' } }),
	'/ota.version': () => new Response(`${version('v2')}\n`),
}

Bun.serve({
	port,
	fetch(request) {
		const path = new URL(request.url).pathname
		if (path === '/run') {
			run = `${start}-${++runs}`
			return new Response(run)
		}
		return routes[path]?.() ?? new Response('not found', { status: 404 })
	},
})
