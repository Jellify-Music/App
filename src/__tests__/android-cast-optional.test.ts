import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..', '..')
const player = join(root, 'node_modules', 'nitro-ui-player', 'android')
const media = join(player, 'src/main/java/com/margelo/nitro/nitroplayer/media')

function read(path: string): string {
	return readFileSync(path, 'utf8')
}

describe('Android build without Google Cast', () => {
	it('adds the Cast libraries only when Cast is enabled, and turns it off with -Pfoss=true', () => {
		const gradle = read(join(player, 'nitro-ui.gradle'))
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
		const gradle = read(join(player, 'nitro-ui.gradle'))
		expect(gradle).toMatch(/task\.exclude\("\*\*\/media\/CastUnavailable\.kt"\)/)
		for (const name of [
			'CastBackend',
			'CastSessionController',
			'NitroCastConfig',
			'NitroCastOptionsProvider',
			'NitroMediaItemConverter',
		]) {
			expect(gradle).toContain(`"${name}"`)
		}
	})

	it('keeps Cast framework imports out of the files every build compiles', () => {
		const service = read(join(media, 'PlaybackService.kt'))
		expect(service).not.toMatch(
			/import (com\.google\.android\.gms|androidx\.media3\.cast|androidx\.mediarouter)/,
		)
		expect(service).toMatch(/CastBackend\.init\(/)
		const unavailable = read(join(media, 'CastUnavailable.kt'))
		expect(unavailable).not.toMatch(
			/com\.google\.android\.gms|androidx\.media3\.cast|androidx\.mediarouter/,
		)
		expect(unavailable).toMatch(/class CastSessionController/)
		expect(unavailable).toMatch(/object NitroCastConfig/)
		expect(unavailable).toMatch(/object CastBackend/)
	})
})
