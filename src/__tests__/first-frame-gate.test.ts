import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const patch = readFileSync(
	join(import.meta.dir, '..', '..', 'patches', 'nitro-ui-runtime@0.6.0.patch'),
	'utf8',
)
const activity = patch.slice(
	patch.indexOf('a/android/src/main/java/com/margelo/nitroui/runtime/NitroActivity.kt'),
)

describe('NitroActivity patch', () => {
	it('draws a content-free first frame on a cold start, so the system removes the splash onto the window background and not onto a window with no buffer', () => {
		expect(activity).toContain(
			'if (session.window == null) showContentAfterFirstFrame(container)',
		)
		expect(activity).toContain('container.visibility = View.INVISIBLE')
	})

	it('shows the content right after that first frame has been drawn', () => {
		const body = activity.slice(activity.indexOf('private fun showContentAfterFirstFrame'))
		expect(body).toContain('addOnDrawListener')
		expect(body.indexOf('container.visibility = View.VISIBLE')).toBeGreaterThan(
			body.indexOf('onDraw'),
		)
	})
})
