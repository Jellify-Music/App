import { queryClient } from '../../api/client'
import type { DownloadedTrack } from 'nitro-ui-player'
import ALL_DOWNLOADS_QUERY from './queries'

export const ensureDownloadedTracks = async () =>
	await queryClient.query<DownloadedTrack[]>({ ...ALL_DOWNLOADS_QUERY, staleTime: 'static' })
