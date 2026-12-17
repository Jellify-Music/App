import type { TrackItem } from 'nitro-ui-player'

const LyricsQueryKey = (track: TrackItem | null) => ['TRACK_LYRICS', track?.id]

export default LyricsQueryKey
