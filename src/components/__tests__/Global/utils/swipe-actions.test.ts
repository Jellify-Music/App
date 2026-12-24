import { describe, expect, mock, test } from 'bun:test'
import i18n from '../../../../i18n'
import { buildSwipeConfig } from '../../../Global/utils/swipe-actions'

const handlers = {
	addToQueue: mock(),
	toggleFavorite: mock(),
	addToPlaylist: mock(),
	playNext: mock(),
}

describe('buildSwipeConfig', () => {
	test('defaults give a favourite and playlist menu on the left and play later on the right', () => {
		const cfg = buildSwipeConfig({
			left: ['ToggleFavorite', 'AddToPlaylist'],
			right: ['AddToQueue'],
			handlers,
			t: i18n.t,
		})
		expect(cfg.leftAction).toBeUndefined()
		expect(cfg.rightActions).toBeUndefined()
		expect(cfg.leftActions).toEqual([
			{
				label: 'Toggle favorite',
				icon: 'heart',
				color: 'primary',
				onPress: handlers.toggleFavorite,
			},
			{
				label: 'Add to playlist',
				icon: 'playlist-plus',
				color: 'color',
				onPress: handlers.addToPlaylist,
			},
		])
		expect(cfg.rightAction).toEqual({
			label: 'Play later',
			icon: 'playlist-play',
			color: 'success',
			onTrigger: handlers.addToQueue,
		})
	})

	test('single actions use their own icons', () => {
		expect(
			buildSwipeConfig({ left: ['AddToPlaylist'], right: ['PlayNext'], handlers, t: i18n.t }),
		).toEqual({
			leftAction: {
				label: 'Add to playlist',
				icon: 'plus-circle-outline',
				color: 'color',
				onTrigger: handlers.addToPlaylist,
			},
			rightAction: {
				label: 'Play next',
				icon: 'playlist-music',
				color: 'success',
				onTrigger: handlers.playNext,
			},
		})
	})

	test('empty sides produce nothing', () => {
		expect(buildSwipeConfig({ left: [], right: [], handlers, t: i18n.t })).toEqual({})
	})
})
