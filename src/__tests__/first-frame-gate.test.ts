import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const patch = readFileSync(
	join(import.meta.dir, '..', '..', 'patches', 'nitro-ui-runtime@0.6.1.patch'),
	'utf8',
)
const section = (file: string) => {
	const start = patch.indexOf(`+++ b/android/src/main/java/com/margelo/nitroui/runtime/${file}`)
	const next = patch.indexOf('\ndiff --git', start)
	return patch.slice(start, next === -1 ? undefined : next)
}
const activity = section('NitroActivity.kt')
const runtime = section('JSRuntime.kt')

describe('NitroActivity patch', () => {
	it('does not hold the first frame of a Release cold start on Android 12+, so it is drawn before JavaScript starts', () => {
		expect(activity).toContain('val deferred = !BuildConfig.DEBUG')
		expect(activity).toContain(
			'(BuildConfig.DEBUG == false && !deferred) || DevServerStart.isLoading',
		)
	})

	it('starts JavaScript from a post after the first draw, not inside the first layout pass', () => {
		const body = activity.slice(activity.indexOf('private fun startAfterFirstFrame'))
		expect(body).toContain('addOnDrawListener')
		expect(body.indexOf('decor.post')).toBeGreaterThan(body.indexOf('onDraw'))
		expect(activity).toContain('if (window == null && deferred) startAfterFirstFrame()')
	})

	it('keeps the system splash view until the frame that draws the tree has been rendered and presented', () => {
		expect(activity).toContain('exitingSplash = splashView')
		const body = activity.slice(activity.indexOf('private fun removeSplashWhenSettled'))
		expect(body).toContain('window.shouldKeepSplashScreen(waitForLists = false)) return false')
		expect(body.indexOf('releaseSplashAfterFrame')).toBeGreaterThan(
			body.indexOf('return false'),
		)
		const after = activity.slice(activity.indexOf('private fun releaseSplashAfterFrame'))
		expect(after).toContain('addOnFrameMetricsAvailableListener')
		expect(after).toContain('if (released) return')
		expect(after.indexOf('removeOnFrameMetricsAvailableListener(this)')).toBeGreaterThan(
			after.indexOf('released = true'),
		)
	})

	it('removes the splash view after a bounded wait if that frame never comes', () => {
		expect(activity).toContain('private const val SPLASH_TIMEOUT_MS = 4000L')
		expect(activity).toContain('content.postDelayed(::releaseSplash, SPLASH_TIMEOUT_MS)')
	})

	it('does not make the main thread wait for the native library load', () => {
		expect(activity).toContain(
			'RuntimeLibrary.whenLoaded { afterSplashHandover(::startRuntime) }',
		)
		expect(runtime).toContain('fun whenLoaded(action: () -> Unit)')
		expect(runtime).toContain('main.post {')
	})

	it('starts JavaScript only after the system has handed the splash view over, so a slow start cannot outlast the transfer', () => {
		const body = activity.slice(activity.indexOf('private fun afterSplashHandover'))
		expect(activity).toContain('private const val HANDOVER_WAIT_MS = 300L')
		expect(activity).toContain('onHandover?.invoke()')
		expect(body).toContain('if (exitingSplash != null) return action()')
		expect(body).toContain('window.decorView.postDelayed(run, HANDOVER_WAIT_MS)')
		expect(body).toContain('if (!done)')
	})
})
