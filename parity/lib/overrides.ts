export type Override = { file: string; after: string; insert: string }

const FIGTREE: Override = {
	file: 'flows/home/flow.yaml',
	after: '# Navigate back the home screen no matter where we are\n',
	insert: '- tapOn:\n    id: settings-tab-button\n- waitForAnimationToEnd\n- tapOn:\n    id: settings-nav-appearance\n- waitForAnimationToEnd\n- tapOn:\n    id: settings-font-figtree\n- waitForAnimationToEnd\n- runFlow: ../../subflows/platform/back.yaml\n- waitForAnimationToEnd\n',
}

const COLLAPSED_TAB_BAR: Override = {
	file: 'flows/settings/flow.yaml',
	after: '# Return to hub via tab bar (keep one instance to test both nav paths)\n',
	insert: '- tapOn:\n    text: Collapsed\n- waitForAnimationToEnd\n',
}

const LEAVE_SEARCH: Override = {
	file: 'flows/quick-actions/flow.yaml',
	after: '# Return to home\n',
	insert: '- tapOn:\n    text: Close\n    optional: true\n- waitForAnimationToEnd\n',
}

const LEAVE_SEARCH_BEFORE_DISCOVER: Override = {
	file: 'flows/discover/flow.yaml',
	after: '# Navigate to Discover tab\n',
	insert: LEAVE_SEARCH.insert,
}

const EXPAND_BEFORE_LIBRARY: Override = {
	file: 'flows/quick-actions/flow.yaml',
	after: '# Navigate to Library to test with different content\n',
	insert: '- tapOn:\n    text: Collapsed\n    optional: true\n- waitForAnimationToEnd\n',
}

/**
 * Steps only the rewrite's run gets, as `maestro/` must stay identical to upstream.
 * - Android: the rewrite defaults to Allo; its Figtree option with neutral adjustments renders like
 *   upstream (#691), so Appearance > Figtree is selected before the Home flow, after the sign-in.
 * The rewrite's native iOS 26 tab bar has no test ids on its collapsed states:
 * - it collapses to a pill while a screen scrolls, so the pill is tapped by its label, which
 *   expands the bar, before `settings-tab-button` and (optional) before `library-tab-button`;
 * - while the Search tab is active its field replaces the bar with one pill and a Close button, so
 *   Close is tapped, which leaves Search and brings the full bar back, before `home-tab-button`
 *   and `discover-tab-button`.
 */
export function portOverrides(app: string, platform: string): Override[] {
	if (app !== 'rewrite') return []
	if (platform === 'android') return [FIGTREE]
	return [COLLAPSED_TAB_BAR, LEAVE_SEARCH, LEAVE_SEARCH_BEFORE_DISCOVER, EXPAND_BEFORE_LIBRARY]
}

export function applyOverrides(yaml: string, file: string, overrides: readonly Override[]) {
	let out = yaml
	for (const override of overrides) {
		if (override.file !== file) continue
		if (!out.includes(override.after))
			throw new Error(`Port override anchor not found in ${file}`)
		out = out.replace(override.after, `${override.after}${override.insert}`)
	}
	return out
}
