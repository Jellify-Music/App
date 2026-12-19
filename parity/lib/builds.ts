import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { bundleInfo } from './ios'
import { exec } from './proc'

export type Platform = 'android' | 'ios'

export type Build = { artifact: string; id: string; executable: string }

export const buildDir = (root: string, platform: Platform, app: string) =>
	path.join(root, 'parity-work', 'builds', `${platform}-${app}`)

function aapt2() {
	const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT
	if (!sdk) return null
	const tools = path.join(sdk, 'build-tools')
	if (!existsSync(tools)) return null
	const newest = readdirSync(tools)
		.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
		.pop()
	return newest ? path.join(tools, newest, 'aapt2') : null
}

async function apkId(apk: string) {
	const metadata = path.join(path.dirname(apk), 'output-metadata.json')
	if (existsSync(metadata)) {
		const { applicationId } = JSON.parse(readFileSync(metadata, 'utf8'))
		if (applicationId) return applicationId as string
	}
	const tool = aapt2()
	if (!tool) return null
	const result = await exec([tool, 'dump', 'packagename', apk])
	return result.code === 0 ? result.stdout.trim() : null
}

/** An `.apk` or `.app` path, or a build directory written by `parity/build.ts`. */
export async function resolveBuild(location: string): Promise<Build | null> {
	const manifest = path.join(location, 'build.json')
	if (existsSync(manifest)) {
		const build = JSON.parse(readFileSync(manifest, 'utf8')) as Build
		return { ...build, artifact: path.resolve(location, build.artifact) }
	}
	if (!existsSync(location)) return null
	if (location.endsWith('.apk')) {
		const id = await apkId(location)
		return id ? { artifact: path.resolve(location), id, executable: id } : null
	}
	if (location.endsWith('.app')) {
		const info = await bundleInfo(location)
		return info.id ? { artifact: path.resolve(location), ...info } : null
	}
	return null
}
