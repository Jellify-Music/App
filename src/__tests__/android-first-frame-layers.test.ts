import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

function readInstalled(pkg: string, path: string): string {
	return readFileSync(
		join(import.meta.dir, '..', '..', 'node_modules', pkg, path),
		'utf8',
	).replace(/\s+/g, ' ')
}

describe('Android first Home frame layers', () => {
	it('does not fade in the first screen of a navigation stack', () => {
		const stack = readInstalled(
			'nitro-ui-navigation',
			'android/src/main/java/com/margelo/nitro/navigation/HybridNavigationStack.kt',
		)
		expect(stack).toMatch(
			/if \(animated && previous != null && content\.isAttachedToWindow\) \{ val exit = [^}]*transaction\.setCustomAnimations\(/,
		)
	})

	it('does not animate the first snapshot of a list', () => {
		const list = readInstalled(
			'nitro-ui-renderer',
			'android/src/main/java/com/margelo/nitro/renderer/HybridListView.kt',
		)
		expect(list).toMatch(
			/if \(snapshot\.animated && previous\.isNotEmpty\(\)\) \{ recyclerView\.itemAnimator = itemAnimator/,
		)
	})
})
