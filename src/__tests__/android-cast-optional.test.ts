import { describe, expect, it } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..', '..')
const player = join(root, 'node_modules', 'nitro-ui-player')

function read(path: string): string {
	return readFileSync(path, 'utf8')
}

function kotlinFiles(directory: string): string[] {
	return readdirSync(directory, { recursive: true, encoding: 'utf8' })
		.filter((path) => path.endsWith('.kt'))
		.map((path) => join(directory, path))
}

describe('Android build without Google Cast', () => {
	it('adds the Cast libraries only when Cast is enabled, and turns it off with -Pfoss=true', () => {
		const gradle = read(join(player, 'android', 'nitro-ui.gradle'))
		expect(gradle).toMatch(/nitroPlayerCastEnabled/)
		expect(gradle).toMatch(/: !\(project\.findProperty\("foss"\)/)
		const castDependencies =
			/if \(castEnabled\) \{[^}]*media3-cast[^}]*play-services-cast-framework[^}]*mediarouter[^}]*\}/s
		expect(gradle).toMatch(castDependencies)
		expect(gradle.replace(castDependencies, '')).not.toMatch(
			/play-services-cast|media3-cast|mediarouter/,
		)
	})

	it('compiles the Cast classes or the no-op ones, never both', () => {
		const gradle = read(join(player, 'android', 'nitro-ui.gradle'))
		expect(gradle).toContain('core/android/src/${castEnabled ? "cast" : "nocast"}/java')
		expect(gradle).not.toMatch(/src\/(cast|nocast)\/java/)
	})

	it('keeps Cast framework imports out of the files every build compiles', () => {
		const castImports =
			/import (com\.google\.android\.gms|androidx\.media3\.cast|androidx\.mediarouter)/
		for (const sourceSet of ['main', 'nocast']) {
			for (const file of kotlinFiles(join(player, 'core/android/src', sourceSet))) {
				expect(read(file)).not.toMatch(castImports)
			}
		}
		const media = join(
			player,
			'core/android/src/nocast/java/com/margelo/nitro/nitroplayer/media',
		)
		expect(read(join(media, 'CastSessionController.kt'))).toMatch(/class CastSessionController/)
		expect(read(join(media, 'NitroCastConfig.kt'))).toMatch(/object NitroCastConfig/)
		expect(read(join(media, 'CastSessionFactory.kt'))).toMatch(/object CastSessionFactory/)
	})
})
