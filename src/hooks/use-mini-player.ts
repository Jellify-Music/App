import { useCurrentTrack } from '../stores/player/queue'

export default function useIsMiniPlayerActive(): boolean {
	return !!useCurrentTrack()
}
