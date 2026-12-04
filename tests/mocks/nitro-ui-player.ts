const noop = () => {}
const asyncNoop = async () => {}

export const TrackPlayer = {
	play: noop,
	pause: noop,
	seek: noop,
	skipToNext: noop,
	skipToPrevious: noop,
	setRepeatMode: noop,
	getState: async () => ({ currentState: 'stopped', currentPosition: 0, totalDuration: 0 }),
	onChangeTrack: noop,
	onPlaybackStateChange: noop,
	onPlaybackProgressChange: noop,
}

export const PlayerQueue = {
	createPlaylist: () => 'playlist',
	loadPlaylist: noop,
	deletePlaylist: noop,
	getAllPlaylists: () => [],
	getCurrentPlaylistId: () => null,
	addTrackToPlaylist: noop,
}

export const DownloadManager = { downloadTrack: asyncNoop, deleteDownloadedTrack: asyncNoop }
export const Equalizer = { setEnabled: noop, isEnabled: () => false }
export const AudioDevices = { getAudioDevices: () => [] }
export const AudioRoutePicker = { showRoutePicker: noop }
export const Cast = {}
export const CarPlay = {}
export const AndroidAutoMediaLibrary = {}
export const CastButton = () => null
