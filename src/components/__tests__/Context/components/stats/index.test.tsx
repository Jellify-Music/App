import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'

const closeContextSheet = mock(() => {})
const openAudioSpecsSheet = mock((_params: unknown) => {})

mock.module('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
mock.module('../../../../Context/components', () => ({ default: () => null }))
mock.module('../../../../../stores/context', () => ({ closeContextSheet }))
mock.module('../../../../../stores/audio-specs', () => ({ openAudioSpecsSheet }))

const { default: StatsMenuRow } = await import('../../../../Context/components/stats')

type RowProps = { label: string; onPress: () => void; imageProp: unknown }

beforeEach(() => {
	closeContextSheet.mockClear()
	openAudioSpecsSheet.mockClear()
})

describe('StatsMenuRow', () => {
	it('closes the context sheet and opens the audio specs sheet', () => {
		const item = { Id: 't1' }
		const streamingMediaSourceInfo = { Id: 's' }
		const downloadedMediaSourceInfo = { Id: 'd' }
		const row = (
			StatsMenuRow({
				item,
				streamingMediaSourceInfo,
				downloadedMediaSourceInfo,
			}) as ReactElement<RowProps>
		).props
		expect(row.label).toBe('context.openAudioSpecs')
		expect(row.imageProp).toEqual({ iconName: 'sine-wave' })
		row.onPress()
		expect(closeContextSheet).toHaveBeenCalledTimes(1)
		expect(openAudioSpecsSheet).toHaveBeenCalledWith({
			item,
			streamingMediaSourceInfo,
			downloadedMediaSourceInfo,
		})
	})
})
