import { mock } from 'bun:test'
import type { DownloadQueueStatus, EqualizerState, PlayerState } from 'nitro-ui-player'

const defaults: Array<() => void> = []

const fn = <A extends unknown[], R>(impl: (...args: A) => R) => {
	const mocked = mock<(...args: A) => R>(impl)
	defaults.push(() => {
		mocked.mockReset()
		mocked.mockImplementation(impl)
	})
	return mocked
}

const resolved = <T>(value: T) => fn(async (..._args: unknown[]) => value)
const returns = <T>(value: T) => fn((..._args: unknown[]) => value)
const resolvedEmpty = () => fn(async (..._args: unknown[]) => [] as unknown[])
const noop = () => fn((..._args: unknown[]) => {})

export function resetNitroPlayerMock() {
	defaults.forEach((arm) => arm())
}

const DEFAULT_PLAYER_STATE = Object.freeze({
	currentTrack: null,
	currentPosition: 0,
	totalDuration: 0,
	currentState: 'stopped',
	currentPlaylistId: null,
	currentIndex: -1,
	currentPlayingType: 'not-playing',
})

const EMPTY_STORAGE_INFO = Object.freeze({
	totalDownloadedSize: 0,
	trackCount: 0,
	playlistCount: 0,
	availableSpace: 0,
	totalSpace: 0,
})

export const PlayerQueue = {
	createPlaylist: resolved(''),
	deletePlaylist: resolved(undefined),
	updatePlaylist: resolved(undefined),
	getPlaylist: returns(null),
	getAllPlaylists: fn(() => []),
	addTrackToPlaylist: resolved(undefined),
	addTracksToPlaylist: resolved(undefined),
	removeTrackFromPlaylist: resolved(undefined),
	reorderTrackInPlaylist: resolved(undefined),
	removeTracksFromPlaylist: resolved(undefined),
	shufflePlaylist: resolved(undefined),
	loadPlaylist: resolved(undefined),
	getCurrentPlaylistId: returns(null),
	onPlaylistsChanged: noop(),
	onPlaylistChanged: noop(),
}

export const TrackPlayer = {
	play: resolved(undefined),
	pause: resolved(undefined),
	playSong: resolved(undefined),
	skipToNext: resolved(undefined),
	skipToIndex: resolved(true),
	skipToPrevious: resolved(undefined),
	seek: resolved(undefined),
	addToUpNext: resolved(undefined),
	playNext: resolved(undefined),
	getActualQueue: resolvedEmpty(),
	getState: fn(async (): Promise<PlayerState> => ({ ...DEFAULT_PLAYER_STATE })),
	setRepeatMode: resolved(undefined),
	getRepeatMode: returns('off'),
	configure: resolved(undefined),
	onChangeTrack: noop(),
	onPlaybackStateChange: noop(),
	onSeek: noop(),
	onPlaybackProgressChange: noop(),
	onTimedMetadata: noop(),
	appStartedWithNotification: noop(),
	onAndroidAutoConnectionChange: noop(),
	isAndroidAutoConnected: returns(false),
	setNotificationButtonState: noop(),
	onNotificationButtonPress: noop(),
	setVolume: resolved(undefined),
	updateTracks: resolved(undefined),
	getTracksById: resolvedEmpty(),
	getTracksNeedingUrls: resolvedEmpty(),
	getNextTracks: resolvedEmpty(),
	getCurrentTrackIndex: resolved(-1),
	onTracksNeedUpdate: noop(),
	setPlaybackSpeed: resolved(undefined),
	getPlaybackSpeed: resolved(1),
	removeFromPlayNext: resolved(true),
	removeFromUpNext: resolved(true),
	clearPlayNext: resolved(undefined),
	clearUpNext: resolved(undefined),
	reorderTemporaryTrack: resolved(true),
	getPlayNextQueue: resolvedEmpty(),
	getUpNextQueue: resolvedEmpty(),
	onTemporaryQueueChange: noop(),
}

export const AndroidAutoMediaLibrary = {
	setMediaLibrary: resolved(undefined),
	clearMediaLibrary: resolved(undefined),
	onLoadChildren: noop(),
	onSearch: noop(),
	resolveRequest: noop(),
	setSessionButtons: noop(),
	onSessionButtonPress: noop(),
	onPlaybackResumption: noop(),
}

export const AudioDevices = {
	getAudioDevices: fn(() => []),
	setAudioDevice: resolved(undefined),
	getCurrentOutputs: fn(() => []),
	onOutputsChange: noop(),
}

export const AudioRoutePicker = { showRoutePicker: noop() }

export const CarPlay = {
	setRoot: noop(),
	pushTemplate: noop(),
	popTemplate: noop(),
	popToRoot: noop(),
	showNowPlaying: noop(),
	updateTemplate: noop(),
	reload: noop(),
	isConnected: returns(false),
	onConnectionChange: noop(),
	onSelect: noop(),
	onLoadTemplate: noop(),
	resolveTemplate: noop(),
	onAlbumArtistPress: noop(),
}

export const Cast = {
	configure: resolved(undefined),
	isCasting: returns(false),
	getCastState: returns('no_devices_available'),
	getCastDeviceName: returns(null),
	showCastPicker: noop(),
	startCastDiscovery: noop(),
	stopCastDiscovery: noop(),
	getCastDevices: fn(() => []),
	connectToCastDevice: noop(),
	endCastSession: resolved(undefined),
	onCastStateChange: noop(),
	onTracksNeedCastUrls: noop(),
	setCastUrls: resolved(undefined),
}

export const DownloadManager = {
	configure: noop(),
	getConfig: fn(() => ({})),
	downloadTrack: resolved(''),
	downloadPlaylist: resolvedEmpty(),
	pauseDownload: resolved(undefined),
	resumeDownload: resolved(undefined),
	cancelDownload: resolved(undefined),
	retryDownload: resolved(undefined),
	pauseAllDownloads: resolved(undefined),
	resumeAllDownloads: resolved(undefined),
	cancelAllDownloads: resolved(undefined),
	getDownloadTask: returns(null),
	getActiveDownloads: fn(() => []),
	getQueueStatus: fn(
		() =>
			({
				pendingCount: 0,
				activeCount: 0,
				completedCount: 0,
				failedCount: 0,
				totalBytesToDownload: 0,
				totalBytesDownloaded: 0,
				overallProgress: 0,
			}) satisfies DownloadQueueStatus,
	),
	isDownloading: returns(false),
	getDownloadState: returns(null),
	isTrackDownloaded: resolved(false),
	isPlaylistDownloaded: resolved(false),
	isPlaylistPartiallyDownloaded: resolved(false),
	getDownloadedTrack: resolved(null),
	getAllDownloadedTracks: resolvedEmpty(),
	getDownloadedPlaylist: resolved(null),
	getAllDownloadedPlaylists: resolvedEmpty(),
	getLocalPath: resolved(null),
	deleteDownloadedTrack: resolved(undefined),
	deleteDownloadedPlaylist: resolved(undefined),
	deleteAllDownloads: resolved(undefined),
	getStorageInfo: fn(async () => ({ ...EMPTY_STORAGE_INFO })),
	syncDownloads: resolved(0),
	setPlaybackSourcePreference: noop(),
	getPlaybackSourcePreference: returns('auto'),
	getEffectiveUrl: fn(async (track: { url: string }) => track.url),
	onDownloadProgress: noop(),
	onDownloadStateChange: noop(),
	onDownloadComplete: noop(),
}

export const Equalizer = {
	setEnabled: resolved(undefined),
	isEnabled: returns(false),
	getBands: resolvedEmpty(),
	setBandGain: resolved(undefined),
	setAllBandGains: resolved(undefined),
	getBandRange: fn(() => ({ min: -12, max: 12 })),
	getPresets: fn(() => []),
	getBuiltInPresets: fn(() => []),
	getCustomPresets: fn(() => []),
	applyPreset: resolved(undefined),
	getCurrentPresetName: returns(null),
	saveCustomPreset: resolved(undefined),
	deleteCustomPreset: resolved(undefined),
	getState: fn(
		async () => ({ enabled: false, bands: [], currentPreset: null }) satisfies EqualizerState,
	),
	reset: resolved(undefined),
	onEnabledChange: noop(),
	onBandChange: noop(),
	onPresetChange: noop(),
}

export const useNowPlaying = returns(DEFAULT_PLAYER_STATE)
export const useOnPlaybackStateChange = returns(
	Object.freeze({ state: 'stopped', reason: undefined, isReady: true }),
)
export const useOnChangeTrack = returns(
	Object.freeze({ track: null, reason: undefined, isReady: true }),
)
export const useOnPlaybackProgressChange = returns(
	Object.freeze({ position: 0, totalDuration: 0, isManuallySeeked: undefined }),
)
export const useOnSeek = returns(Object.freeze({ position: undefined, totalDuration: undefined }))
export const useIsCasting = returns(false)
export const useCastState = returns(
	Object.freeze({
		state: 'no_devices_available',
		deviceName: null,
		isCasting: false,
		isReady: true,
	}),
)
export const useDownloadProgress = returns(
	Object.freeze({
		progressMap: new Map(),
		progressList: [],
		overallProgress: 0,
		isDownloading: false,
		getProgress: returns(undefined),
	}),
)
export const useDownloadedTracks = returns(
	Object.freeze({
		downloadedTracks: [],
		downloadedPlaylists: [],
		isTrackDownloaded: returns(false),
		isPlaylistDownloaded: returns(false),
		isPlaylistPartiallyDownloaded: returns(false),
		getDownloadedTrack: returns(undefined),
		getDownloadedPlaylist: returns(undefined),
		refresh: noop(),
		isLoading: false,
	}),
)
export const useDownloadStorage = returns(
	Object.freeze({
		storageInfo: EMPTY_STORAGE_INFO,
		isLoading: false,
		refresh: resolved(undefined),
		formattedSize: '0 B',
		formattedAvailable: '0 B',
		usagePercentage: 0,
	}),
)
export const useOnNotificationButtonPress = noop()
export const useTimedMetadata = returns(undefined)
export const useAudioOutputs = returns({ outputs: [], isReady: true })
export const useAudioDevices = returns(Object.freeze({ devices: [], refresh: noop() }))
export const useCastDevices = returns(Object.freeze([]))
export const usePlaylist = returns(
	Object.freeze({
		currentPlaylist: null,
		currentPlaylistId: null,
		allPlaylists: [],
		allTracks: [],
		isLoading: false,
		refreshPlaylists: noop(),
	}),
)
export const useActualQueue = returns(
	Object.freeze({ queue: [], refreshQueue: noop(), isLoading: false }),
)
export const useDownloadActions = returns(
	Object.freeze({
		downloadTrack: resolved(''),
		downloadPlaylist: resolvedEmpty(),
		pauseDownload: resolved(undefined),
		resumeDownload: resolved(undefined),
		cancelDownload: resolved(undefined),
		retryDownload: resolved(undefined),
		pauseAll: resolved(undefined),
		resumeAll: resolved(undefined),
		cancelAll: resolved(undefined),
		deleteTrack: resolved(undefined),
		deletePlaylist: resolved(undefined),
		deleteAll: resolved(undefined),
		configure: noop(),
		setPlaybackSourcePreference: noop(),
		getPlaybackSourcePreference: returns('auto'),
		isDownloading: false,
		isDeleting: false,
		error: null,
	}),
)
export const useEqualizer = returns(
	Object.freeze({
		isEnabled: false,
		bands: [],
		currentPreset: null,
		setEnabled: resolved(true),
		setBandGain: resolved(true),
		setAllBandGains: resolved(true),
		reset: resolved(undefined),
		isLoading: false,
		gainRange: { min: -12, max: 12 },
	}),
)
export const useEqualizerPresets = returns(
	Object.freeze({
		presets: [],
		builtInPresets: [],
		customPresets: [],
		applyPreset: resolved(true),
		saveCustomPreset: resolved(true),
		deleteCustomPreset: resolved(true),
		currentPreset: null,
		isLoading: false,
		refreshPresets: noop(),
	}),
)
export const useAndroidAutoConnection = returns(Object.freeze({ isConnected: false }))
export const useCarPlayConnection = returns(Object.freeze({ isConnected: false }))

export const CastButton = fn((_props: unknown) => null)

export const AndroidAutoMediaLibraryHelper = {
	set: noop(),
	clear: noop(),
	setChildrenLoader: noop(),
	setSearchHandler: noop(),
	setSessionButtons: noop(),
	onSessionButtonPress: noop(),
	onPlaybackResumption: noop(),
	isAvailable: returns(false),
}

export const CarPlayHelper = {
	set: noop(),
	push: noop(),
	pop: noop(),
	popToRoot: noop(),
	showNowPlaying: noop(),
	update: noop(),
	reload: noop(),
	setTemplateLoader: noop(),
	onSelect: noop(),
	onAlbumArtistPress: noop(),
	onConnectionChange: returns(() => {}),
	isConnected: returns(false),
	isAvailable: returns(false),
}
