import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Icon from '../icon'
import type { FontSizeToken } from '../../../../theme/tokens'
import { useTrackDownloadProgress } from '../../../../providers/DownloadProgress'
import CircularProgressIndicator from './circular-progress-indicator'

interface DownloadIndicatorProps {
	item: BaseItemDto
	size: FontSizeToken
	isDownloaded: boolean
}

export default function DownloadIndicator({ item, size, isDownloaded }: DownloadIndicatorProps) {
	const progress = useTrackDownloadProgress(item.Id)

	if (isDownloaded) return <Icon size={size} name='download-circle' color='success' />
	if (progress?.state !== 'downloading') return null

	return <CircularProgressIndicator progress={progress.progress} size={12} strokeWidth={4} />
}
