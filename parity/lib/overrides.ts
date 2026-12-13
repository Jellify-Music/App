export type Override = { file: string; after: string; insert: string }

const COLLAPSED_TAB_BAR: Override = {
	file: 'flows/settings/flow.yaml',
	after: '# Return to hub via tab bar (keep one instance to test both nav paths)\n',
	insert: '- tapOn:\n    text: Collapsed\n- waitForAnimationToEnd\n',
}

/**
 * Steps only the rewrite's run gets, as `maestro/` must stay identical to upstream. The rewrite's
 * native iOS 26 tab bar collapses while a screen scrolls and its pill has no test id, so before
 * tapping `settings-tab-button` the collapsed pill is tapped by its label, which expands the bar.
 */
export function portOverrides(app: string, platform: string): Override[] {
	return app === 'rewrite' && platform === 'ios' ? [COLLAPSED_TAB_BAR] : []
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
