import { useRef, useState, type ReactNode } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useTranslation } from 'react-i18next'
import { View } from 'nitro-ui-renderer'
import Icon from './icon'
import Spinner from './spinner'
import CircularProgressIndicator from './DownloadIndicator/circular-progress-indicator'
import {
	useCollectionDownload,
	type CollectionDownloadOptions,
} from '../../../hooks/downloads/collection'
import { usePressable } from '../../../theme/pressable'
import { useTheme } from '../../../theme'
import { handleError } from '../../../utils/errors'
import { LoggingContext } from '../../../utils/logging'

export interface DownloadButtonFace {
	testID: string
	label: string
	onPress: () => void
	children: ReactNode
}

type DownloadButtonProps = CollectionDownloadOptions & {
	tracks: BaseItemDto[] | undefined
	/** Fetches the tracks on the first press, where they aren't fetched up front. */
	load?: () => Promise<BaseItemDto[] | undefined>
	/** What the button sits in. */
	container?: (face: DownloadButtonFace) => React.JSX.Element
}

/**
 * Downloads a set of tracks; while that runs, a ring showing how far along it is, which stops it
 * when pressed; once they're all downloaded, removes them.
 */
export default function DownloadButton({
	tracks,
	load,
	container = (face) => <PlainButton {...face} />,
	...options
}: DownloadButtonProps): React.JSX.Element | null {
	const { t } = useTranslation()

	const { color } = useTheme()

	const { state, progress, done, total, removing, download, remove, cancel } =
		useCollectionDownload(tracks, options)

	const [preparing, setPreparing] = useState(false)
	const wanted = useRef(false)

	const prepare = async () => {
		wanted.current = true
		setPreparing(true)
		try {
			const loaded = await load!()
			if (wanted.current && loaded) await download(loaded)
		} catch (error) {
			handleError(error, LoggingContext.Downloads, 'download')
		} finally {
			setPreparing(false)
		}
	}

	const stop = () => {
		wanted.current = false
		setPreparing(false)
		cancel()
	}

	if (state === 'empty' || (state === 'loading' && !load)) return null

	if (removing)
		return container({
			testID: 'download-removing',
			label: t('artist.removeDownloads'),
			onPress: () => {},
			children: <Spinner color='warning' />,
		})

	if (state === 'downloading' || preparing)
		return container({
			testID: 'download-stop',
			label: t('artist.stopDownload', { done, total }),
			onPress: stop,
			children: (
				<View
					layout={{
						width: 28,
						height: 28,
						alignItems: 'center',
						justifyContent: 'center',
					}}>
					<View layout={{ position: 'absolute' }}>
						<CircularProgressIndicator
							progress={progress}
							size={28}
							strokeWidth={4}
							tracked
						/>
					</View>
					{/* A stop square, so the ring reads as something to press */}
					<View
						style={{ background: color, cornerRadius: 2 }}
						layout={{ width: 8, height: 8 }}
					/>
				</View>
			),
		})

	if (state === 'downloaded')
		return container({
			testID: 'download-remove',
			label: t('artist.removeDownloads'),
			onPress: remove,
			children: <Icon name='broom' color='warning' />,
		})

	return container({
		testID: 'download-start',
		label: t('artist.downloadAll'),
		onPress: load && !tracks ? prepare : () => download(),
		children: <Icon name='download-circle-outline' color='success' />,
	})
}

function PlainButton({ testID, label, onPress, children }: DownloadButtonFace) {
	const press = usePressable({ onPress, opacity: 0.5 })

	return (
		<View
			testID={testID}
			accessible
			accessibilityLabel={label}
			gestureRecognizers={press}
			layout={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
			{children}
		</View>
	)
}
