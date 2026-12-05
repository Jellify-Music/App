import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useDownloadProgress } from 'nitro-ui-player'
import Icon from '../icon'
import { useIsDownloaded } from '../../../../hooks/downloads'
import type { FontSizeToken } from '../../../../theme/tokens'
import CircularProgressIndicator from './circular-progress-indicator'

interface DownloadIndicatorProps {
	item: BaseItemDto
	size: FontSizeToken
}

export default function DownloadIndicator({ item, size }: DownloadIndicatorProps) {
	const itemId = item.Id
	const isDownloaded = useIsDownloaded(itemId)
	const trackIds = itemId ? [itemId] : []

	const { overallProgress, isDownloading } = useDownloadProgress({
		trackIds,
		activeOnly: true,
	})

	const isVisible = isDownloaded || isDownloading

	if (!isVisible) return null

	return isDownloaded ? (
		<Icon size={size} name='download-circle' color='success' />
	) : (
		<CircularProgressIndicator progress={overallProgress} size={12} strokeWidth={4} />
	)
}
