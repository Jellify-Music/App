import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readBuildConfig, releaseName } from './generate-config'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const androidRelease = '.nitro/android/runtime-build/generated/nitroUI'

type Platform = 'android' | 'ios'

export function uploadCommand(
	platform: Platform,
	staged: string,
	{ version, buildNumbers }: ReturnType<typeof readBuildConfig>,
) {
	const build = buildNumbers[platform]
	return [
		'node_modules/.bin/sentry-cli',
		'sourcemaps',
		'upload',
		'--release',
		releaseName(version, build),
		'--dist',
		String(build),
		'--url-prefix',
		'~/',
		'--no-rewrite',
		join(staged, 'main.hbc'),
		join(staged, 'main.hbc.map'),
	]
}

export function missingCredentials(env: Record<string, string | undefined>) {
	return ['SENTRY_AUTH_TOKEN', 'SENTRY_URL', 'SENTRY_ORG', 'SENTRY_PROJECT'].filter(
		(name) => !env[name],
	)
}

function locate(platform: Platform, bundle?: string, map?: string) {
	if (platform === 'android') {
		return {
			bundle: bundle ?? join(root, androidRelease, 'assets/release/main.js'),
			map: map ?? join(root, androidRelease, 'sourcemaps/release/main.hbc.map'),
		}
	}
	if (bundle === undefined || map === undefined)
		throw new Error('iOS needs --bundle <main.hbc> and --map <main.hbc.map>.')
	return { bundle, map }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const args = process.argv.slice(2)
	const option = (name: string) => {
		const index = args.indexOf(name)
		return index === -1 ? undefined : args[index + 1]
	}
	const platform = args[0]
	if (platform !== 'android' && platform !== 'ios')
		throw new Error(
			'Usage: upload-sourcemaps.ts android|ios [--bundle f] [--map f] [--dry-run]',
		)
	const dryRun = args.includes('--dry-run')

	const missing = missingCredentials(process.env)
	if (missing.length > 0 && !dryRun) {
		console.log(`Skipping source map upload: ${missing.join(', ')} not set.`)
		process.exit(0)
	}

	const files = locate(platform, option('--bundle'), option('--map'))
	for (const file of Object.values(files)) {
		if (!existsSync(file)) throw new Error(`Missing ${file}. Build a Release first.`)
	}
	const staged = join(root, '.nitro/sourcemaps', platform)
	mkdirSync(staged, { recursive: true })
	copyFileSync(files.bundle, join(staged, 'main.hbc'))
	copyFileSync(files.map, join(staged, 'main.hbc.map'))

	const command = uploadCommand(platform, staged, readBuildConfig())
	if (dryRun) {
		console.log(command.join(' '))
		process.exit(0)
	}
	const upload = Bun.spawnSync(command, { cwd: root, stdout: 'inherit', stderr: 'inherit' })
	process.exit(upload.exitCode)
}
