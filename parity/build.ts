import {
	cpSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { buildDir, type Build, type Platform } from './lib/builds'
import { bundleInfo } from './lib/ios'
import { execInherit } from './lib/proc'

const root = path.resolve(import.meta.dir, '..')
const MAESTRO_FLAGS = ['OTA_UPDATE_ENABLED=false', 'IS_MAESTRO_BUILD=true']

const { values } = parseArgs({
	options: {
		platform: { type: 'string' },
		app: { type: 'string' },
		abi: { type: 'string', default: 'arm64-v8a' },
		'upstream-dir': { type: 'string', default: 'parity-work/upstream' },
	},
})
const platform = values.platform as Platform
const app = values.app
if ((platform !== 'android' && platform !== 'ios') || (app !== 'upstream' && app !== 'rewrite')) {
	console.error(
		'Usage: bun parity/build.ts --platform android|ios --app upstream|rewrite [--abi arm64-v8a|x86_64] [--upstream-dir parity-work/upstream]',
	)
	process.exit(2)
}

async function step(command: string[], cwd: string, env?: Record<string, string>) {
	const code = await execInherit(command, { cwd, env })
	if (code !== 0) throw new Error(`${command.join(' ')} exited ${code}`)
}

const utf8 = { LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' }

async function buildUpstream(dir: string): Promise<string> {
	await step(['bun', 'i'], dir)
	await step(['bun', 'scripts/updateEnv.js', ...MAESTRO_FLAGS], dir)
	if (platform === 'android') {
		await step(
			['./gradlew', 'assembleRelease', `-PreactNativeArchitectures=${values.abi}`],
			path.join(dir, 'android'),
		)
		return path.join(dir, `android/app/build/outputs/apk/release/app-${values.abi}-release.apk`)
	}
	const env: Record<string, string> = { ...utf8 }
	if (process.env.RUNNER_ENVIRONMENT === 'self-hosted')
		env.BUNDLE_PATH = path.join(homedir(), '.bundle', 'jellify-gems')
	await step(['bun', 'pod:install'], dir, env)
	await step(
		[
			'xcodebuild',
			'-derivedDataPath',
			'build',
			'-workspace',
			'Jellify.xcworkspace',
			'-scheme',
			'Jellify - Release',
			'-sdk',
			'iphonesimulator',
			'-configuration',
			'Release',
			'-destination',
			'generic/platform=iOS Simulator',
			'ARCHS=arm64',
			'CODE_SIGNING_ALLOWED=NO',
			'build',
		],
		path.join(dir, 'ios'),
		utf8,
	)
	return path.join(dir, 'ios/build/Build/Products/Release-iphonesimulator/Jellify.app')
}

async function buildRewrite(): Promise<string> {
	const envFile = path.join(root, '.env')
	const original = existsSync(envFile) ? readFileSync(envFile, 'utf8') : null
	try {
		await step(['bun', 'scripts/updateEnv.js', ...MAESTRO_FLAGS], root)
		await step(['bun', 'run', 'generate-config'], root)
		if (platform === 'android') {
			await step(
				[
					'bun',
					'run',
					'nitro-ui',
					'android',
					'--build-only',
					'--release',
					'--abi',
					values.abi!,
				],
				root,
			)
			const metadata = JSON.parse(
				readFileSync(path.join(root, '.nitro/android/apks/release.json'), 'utf8'),
			) as { elements: { outputFile: string }[] }
			return metadata.elements[0]!.outputFile
		}
		await step(['bun', 'run', 'nitro-ui', 'ios', '--build-only', '--release'], root)
		const products = path.join(root, '.nitro/build/Build/Products/Release-iphonesimulator')
		const bundle = readdirSync(products).find((name) => name.endsWith('.app'))
		if (!bundle) throw new Error(`No .app in ${products}`)
		return path.join(products, bundle)
	} finally {
		if (original !== null) {
			writeFileSync(envFile, original)
			await step(['bun', 'run', 'generate-config'], root)
		}
	}
}

const artifact =
	app === 'upstream'
		? await buildUpstream(path.resolve(values['upstream-dir']!))
		: await buildRewrite()
const out = buildDir(root, platform, app)
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
let build: Build
if (platform === 'android') {
	const metadataFile = path.join(path.dirname(artifact), 'output-metadata.json')
	const metadata = JSON.parse(
		readFileSync(
			existsSync(metadataFile)
				? metadataFile
				: path.join(root, '.nitro/android/apks/release.json'),
			'utf8',
		),
	) as { applicationId: string }
	cpSync(artifact, path.join(out, 'app.apk'))
	build = { artifact: 'app.apk', id: metadata.applicationId, executable: metadata.applicationId }
} else {
	const name = path.basename(artifact)
	cpSync(artifact, path.join(out, name), { recursive: true })
	build = { artifact: name, ...(await bundleInfo(artifact)) }
}
writeFileSync(path.join(out, 'build.json'), `${JSON.stringify(build, null, '\t')}\n`)
console.log(`Built ${build.id}: ${path.join(out, build.artifact)}`)
