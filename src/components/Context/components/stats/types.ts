import type { BaseItemDto, MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client/models'

export interface StatsMenuRowProps {
	item: BaseItemDto
	streamingMediaSourceInfo?: MediaSourceInfo | undefined
	downloadedMediaSourceInfo?: MediaSourceInfo | undefined
}
