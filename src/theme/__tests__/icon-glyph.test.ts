import { afterEach, describe, expect, it, spyOn } from 'bun:test'
import { resolveGlyph } from '../icon-glyph'

const UPSTREAM_ICON_NAMES = [
	'access-point',
	'account-music',
	'alert',
	'alpha-e-box-outline',
	'arrow-right',
	'arrow-right-bottom',
	'arrow-right-circle',
	'book-music',
	'broom',
	'cassette',
	'cast-audio',
	'cast-audio-variant',
	'cellphone-arrow-down',
	'chat',
	'check',
	'check-circle-outline',
	'chevron-down',
	'chevron-left',
	'chevron-right',
	'chevron-up',
	'circle-outline',
	'clipboard-outline',
	'close-circle',
	'close-circle-outline',
	'code-braces',
	'code-tags',
	'coffee-outline',
	'cog',
	'comment-quote-outline',
	'content-save',
	'creation',
	'delete',
	'delete-circle',
	'delete-sweep-outline',
	'disc',
	'dots-horizontal',
	'dots-horizontal-circle-outline',
	'download',
	'download-circle',
	'download-circle-outline',
	'download-multiple',
	'drag-horizontal-variant',
	'file-music',
	'filter',
	'filter-remove',
	'filter-variant',
	'floppy',
	'gesture-swipe',
	'github',
	'grid',
	'harddisk',
	'heart',
	'heart-outline',
	'home',
	'human-greeting-variant',
	'information',
	'information-outline',
	'invert-colors',
	'lock',
	'lock-open',
	'lock-outline',
	'logout',
	'magnify',
	'minus-circle-outline',
	'music-box-multiple',
	'music-box-outline',
	'music-note',
	'palette',
	'patreon',
	'pause',
	'pencil',
	'play',
	'play-circle',
	'playlist-music',
	'playlist-play',
	'playlist-plus',
	'playlist-remove',
	'plus-circle-outline',
	'radar',
	'radio-tower',
	'refresh',
	'repeat',
	'repeat-once',
	'restart',
	'server',
	'shield-account',
	'shield-alert',
	'shield-check',
	'shuffle',
	'sine-wave',
	'skip-next',
	'skip-previous',
	'sort',
	'speaker-off',
	'swap-horizontal',
	'theme-light-dark',
	'trash-can-outline',
	'weather-night',
	'white-balance-sunny',
]

describe('resolveGlyph', () => {
	afterEach(() => {
		spyOn(console, 'warn').mockRestore()
	})

	it('resolves every icon name used upstream without warning', () => {
		const warn = spyOn(console, 'warn').mockImplementation(() => {})
		for (const name of UPSTREAM_ICON_NAMES) {
			expect(resolveGlyph(name)).not.toBe('?')
		}
		expect(warn).not.toHaveBeenCalled()
	})

	it('maps names to single private-use glyphs', () => {
		expect(resolveGlyph('check').codePointAt(0)).toBe(0xf012c)
		expect(resolveGlyph('home').length).toBe(2)
	})

	it('warns and returns a placeholder for unknown names', () => {
		const warn = spyOn(console, 'warn').mockImplementation(() => {})
		expect(resolveGlyph('not-an-icon')).toBe('?')
		expect(warn).toHaveBeenCalledTimes(1)
	})
})
