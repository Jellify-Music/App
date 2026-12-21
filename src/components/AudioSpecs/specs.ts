import type { MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client'
import { parseBitrateFromTranscodingUrl } from '../../utils/audio/transcoding'

export function getMediaSourceSpecs({
	Bitrate,
	Container,
	TranscodingUrl,
	TranscodingContainer,
}: MediaSourceInfo) {
	return {
		bitrate: (TranscodingUrl && parseBitrateFromTranscodingUrl(TranscodingUrl)) || Bitrate,
		container: TranscodingContainer || Container,
		transcoded: !!TranscodingUrl,
	}
}
