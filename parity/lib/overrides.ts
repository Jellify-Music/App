export type Override = { file: string; after: string; insert: string }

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
 * Steps only the rewrite's run gets, as `maestro/` must stay identical to upstream. The rewrite's
 * native iOS 26 tab bar has no test ids on its collapsed states:
 * - it collapses to a pill while a screen scrolls, so the pill is tapped by its label, which
 *   expands the bar, before `settings-tab-button` and (optional) before `library-tab-button`;
 * - while the Search tab is active its field replaces the bar with one pill and a Close button, so
 *   Close is tapped, which leaves Search and brings the full bar back, before `home-tab-button`
 *   and `discover-tab-button`.
 */
export function portOverrides(app: string, platform: string): Override[] {
	return app === 'rewrite' && platform === 'ios'
		? [COLLAPSED_TAB_BAR, LEAVE_SEARCH, LEAVE_SEARCH_BEFORE_DISCOVER, EXPAND_BEFORE_LIBRARY]
		: []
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
