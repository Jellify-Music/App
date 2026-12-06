import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import AudioSpecsSheet from '../../AudioSpecs'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import i18n from '../../../i18n'
import { closeAudioSpecsSheet, openAudioSpecsSheet } from '../../../stores/audio-specs'
import { hasText } from '../../../__tests__/support/press'
import { recordPresses, stopRecordingPresses } from '../../../__tests__/support/press'

const item = { Id: 'track-1', Name: 'Blackstar', Type: 'Audio' as const }

const flac = { Id: 'flac', Container: 'flac', Bitrate: 1411000 }
const transcoded = {
	Id: 'tc',
	Container: 'flac',
	TranscodingContainer: 'aac',
	TranscodingUrl: '/Audio/track-1/universal?Container=aac&AudioBitrate=192000',
}

async function renderSheet() {
	recordPresses()
	await render(
		<ThemeProvider>
			<View layout={{ width: 400, height: 800 }}>
				<AudioSpecsSheet />
			</View>
		</ThemeProvider>,
	)
}

afterEach(() => {
	closeAudioSpecsSheet()
	stopRecordingPresses()
})

describe('Audio specs sheet', () => {
	it('renders nothing until opened', async () => {
		await renderSheet()
		expect(hasText('Stream Specs')).toBe(false)
	})

	it('shows direct stream specs for a FLAC track', async () => {
		await renderSheet()
		openAudioSpecsSheet({ item, streamingMediaSourceInfo: flac })
		await waitFor(() => expect(hasText('Stream Specs')).toBe(true))
		expect(hasText(i18n.t('audioSpecs.directStream'))).toBe(true)
		expect(hasText('1411kbps')).toBe(true)
		expect(hasText('FLAC')).toBe(true)
		expect(hasText('Download Specs')).toBe(false)
	})

	it('shows transcoded stream specs', async () => {
		await renderSheet()
		openAudioSpecsSheet({ item, streamingMediaSourceInfo: transcoded })
		await waitFor(() => expect(hasText(i18n.t('audioSpecs.transcodedStream'))).toBe(true))
		expect(hasText('192kbps')).toBe(true)
		expect(hasText('AAC')).toBe(true)
	})

	it('shows both sections for stream and download', async () => {
		await renderSheet()
		openAudioSpecsSheet({
			item,
			streamingMediaSourceInfo: flac,
			downloadedMediaSourceInfo: flac,
		})
		await waitFor(() => expect(hasText('Download Specs')).toBe(true))
		expect(hasText('Stream Specs')).toBe(true)
		expect(hasText(i18n.t('audioSpecs.downloadedFile'))).toBe(true)
	})
})
