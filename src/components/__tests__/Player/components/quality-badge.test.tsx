import { afterAll, beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'
import type { MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client'

const pressable = [{}]

mock.module('../../../../hooks/downloads', () => ({ useIsDownloaded: () => false }))
mock.module('../../../../theme/pressable', () => ({ usePressable: () => pressable }))
mock.module('../../../../stores/audio-specs', () => ({ openAudioSpecsSheet: () => {} }))

const { default: QualityBadge } = await import('../../../Player/components/quality-badge')
const glass = await import('nitro-ui-glass')
const { View } = await import('unistyles')
const { themed } = await import('../../../../theme/styles')

const setLiquidGlassSupported = (isLiquidGlassSupported: boolean) =>
	mock.module('nitro-ui-glass', () => ({ ...glass, isLiquidGlassSupported }))

type Node = ReactElement<{
	gestureRecognizers?: unknown
	style?: unknown
	children?: ReactElement<{ children?: string; color?: string }>
}>

const mediaSourceInfo: MediaSourceInfo = { Container: 'flac', Bitrate: 1411000 }

const badge = (info = mediaSourceInfo) =>
	QualityBadge({ item: { Id: 'track' }, mediaSourceInfo: info }) as Node

beforeEach(() => setLiquidGlassSupported(false))

afterAll(() => setLiquidGlassSupported(false))

describe('QualityBadge', () => {
	it('draws the solid primary badge where Liquid Glass is unsupported', () => {
		const node = badge()

		expect(node.type).toBe(View)
		expect((node.props.style as unknown[])[0]).toEqual(themed.background('primary'))
		expect(node.props.gestureRecognizers).toBe(pressable)
		expect(node.props.children!.props.children).toBe('1411kbps FLAC')
	})

	it('draws the solid primary badge on Liquid Glass, over the glass background', () => {
		setLiquidGlassSupported(true)
		const node = badge()

		expect(node.type).toBe(View)
		expect((node.props.style as unknown[])[0]).toEqual(themed.background('primary'))
		expect(node.props.gestureRecognizers).toBe(pressable)
		expect(node.props.children!.props.children).toBe('1411kbps FLAC')
	})

	it('shows the source bitrate when the transcoding url has none (#1758)', () => {
		const node = badge({ ...mediaSourceInfo, TranscodingUrl: '/Audio/1/universal?a=b' })

		expect(node.props.children!.props.children).toBe('1411kbps FLAC')
	})
})
