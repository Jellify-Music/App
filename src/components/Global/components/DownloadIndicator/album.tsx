import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useQuery } from '@tanstack/react-query'
import type { DownloadedTrack } from 'nitro-ui-player'
import { View } from 'unistyles'
import Icon from '../icon'
import CircularProgressIndicator from './circular-progress-indicator'
import ALL_DOWNLOADS_QUERY from '../../../../hooks/downloads/queries'
import { useDownloadQueueStore } from '../../../../stores/downloads-queue'
import { useDownloadingProgress } from '../../../../providers/DownloadProgress'
import { countDownloadedByAlbum } from '../../../../utils/downloaded-albums'
import { FULL_RADIUS, themed } from '../../../../theme/styles'

/**
 * How an album's download stands: a ring while any of its tracks are on their way, and the tick
 * once all of them are downloaded. Nothing otherwise.
 *
 * @param badge Puts it on a round backing, to sit over artwork
 */
export default function AlbumDownloadIndicator({
	album,
	badge,
}: {
	album: BaseItemDto
	badge?: boolean
}): React.JSX.Element | null {
	const queue = useDownloadQueueStore((state) => state.tracks)
	const queuedIds = Object.keys(queue).filter((id) => queue[id]!.albumId === album.Id)

	const { data: done = 0 } = useQuery({
		...ALL_DOWNLOADS_QUERY,
		select: (downloads: DownloadedTrack[]) => countDownloadedByAlbum(downloads)[album.Id!] ?? 0,
	})

	const running = useDownloadingProgress(queuedIds)

	const downloading = queuedIds.length > 0
	const downloaded = !downloading && !!album.ChildCount && done >= album.ChildCount

	if (!downloading && !downloaded) return null

	return (
		<View
			testID={downloading ? 'album-downloading' : 'album-downloaded'}
			isUserInteractionEnabled={false}
			style={badge ? [themed.background('background75'), { cornerRadius: FULL_RADIUS }] : []}
			layout={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
			{downloading ? (
				<CircularProgressIndicator
					progress={(done + running) / (done + queuedIds.length)}
					size={14}
					strokeWidth={3}
					tracked
				/>
			) : (
				<Icon size='5' name='download-circle' color='success' />
			)}
		</View>
	)
}
