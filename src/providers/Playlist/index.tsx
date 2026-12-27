import { useUpdatePlaylist } from '../../api/mutations/playlist'
import { usePlaylistTracks } from '../../api/queries/playlist'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import type { QueryObserverResult, RefetchOptions, UseMutateFunction } from '@tanstack/react-query'
import {
	createContext,
	type Dispatch,
	type ReactNode,
	type RefObject,
	type SetStateAction,
	use,
	useEffect,
	useRef,
	useState,
} from 'react'
import { applyHapticFeedback } from '../../utils/haptics'
import type { ReorderEvent } from '../../components/Global/components/Lists/reorderable-list'
import { useTranslation } from 'react-i18next'

interface PlaylistContext {
	playlist: BaseItemDto
	canEdit?: boolean | undefined
	editing: boolean
	setEditing: Dispatch<SetStateAction<boolean>>
	newName: string
	setNewName: Dispatch<SetStateAction<string>>
	onCancelEditing: () => void
	onRemoveTrack: (track: BaseItemDto) => void
	onReorder: (event: ReorderEvent<BaseItemDto>) => void
	updatePlaylist: UseMutateFunction<
		void,
		Error,
		{
			playlist: BaseItemDto
			tracks: BaseItemDto[]
			newName: string
		},
		unknown
	>
	isUpdatingPlaylist: boolean
	playlistTracks: BaseItemDto[]

	playlistTrackIds: RefObject<string[]>

	refetch: (
		options?: RefetchOptions | undefined,
	) => Promise<QueryObserverResult<BaseItemDto[], Error>>
	isPending: boolean
}

export const PlaylistContext = createContext<PlaylistContext>({
	playlist: {},
	canEdit: true,
	editing: false,
	setEditing: () => {},
	newName: '',
	setNewName: () => {},
	onCancelEditing: () => {},
	onReorder: () => {},
	onRemoveTrack: () => {},
	updatePlaylist: () => Promise.resolve(),
	isUpdatingPlaylist: false,
	playlistTracks: [],
	playlistTrackIds: {
		current: [],
	},
	refetch: () => Promise.resolve({} as QueryObserverResult<BaseItemDto[], Error>),
	isPending: false,
})

interface PlaylistProviderProps {
	playlist: BaseItemDto
	canEdit?: boolean | undefined
	children: ReactNode
}

export const PlaylistProvider = ({ playlist, canEdit, children }: PlaylistProviderProps) => {
	const { t } = useTranslation()

	const playlistTrackIds = useRef<string[]>([])

	const [editing, setEditing] = useState<boolean>(false)

	const [newName, setNewName] = useState<string>(
		playlist.Name ?? t('placeholders.untitledPlaylist'),
	)

	const [playlistTracks, setPlaylistTracks] = useState<BaseItemDto[]>([])

	const { data: tracks, isPending, refetch, isSuccess } = usePlaylistTracks(playlist)

	const { mutate: updatePlaylist, isPending: isUpdatingPlaylist } = useUpdatePlaylist({
		onSettled: () => {
			setEditing(false)
		},
		onError: () => {
			applyHapticFeedback('error')
			setNewName(playlist.Name ?? '')
			setPlaylistTracks(tracks ?? [])
			playlistTrackIds.current = tracks?.map((track) => track.Id!) ?? []
		},
	})

	const onCancelEditing = () => {
		setEditing(false)
		setNewName(playlist.Name ?? '')
		setPlaylistTracks(tracks ?? [])
	}

	const onRemoveTrack = (track: BaseItemDto) => {
		setPlaylistTracks(playlistTracks.filter(({ Id }) => Id !== track.Id))
	}

	const onReorder = (event: ReorderEvent<BaseItemDto>) => {
		setPlaylistTracks(event.data)
	}

	/** The IDs of the server's tracks at the last sync, to tell which ones are new */
	const syncedTrackIds = useRef(new Set<string>())

	useEffect(() => {
		if (isPending || !isSuccess) return

		const added = tracks.filter(({ Id }) => !syncedTrackIds.current.has(Id!))
		syncedTrackIds.current = new Set(tracks.map(({ Id }) => Id!))

		// A track added while editing (i.e. from the suggestions) must not discard
		// the removals, reordering and so on that haven't been saved yet
		if (editing)
			setPlaylistTracks((current) => [
				...current,
				...added.filter(({ Id }) => !current.some((track) => track.Id === Id)),
			])
		else setPlaylistTracks(tracks)
	}, [tracks, isPending, isSuccess])

	useEffect(() => {
		if (!editing) refetch()
	}, [editing])

	useEffect(() => {
		playlistTrackIds.current = tracks?.map(({ Id }) => Id!) ?? []
	}, [tracks])

	const value = {
		playlist,
		canEdit,
		editing,
		setEditing,
		onCancelEditing,
		onRemoveTrack,
		onReorder,
		updatePlaylist,
		refetch,
		newName,
		setNewName,
		isUpdatingPlaylist,
		playlistTracks,
		playlistTrackIds,
		isPending,
	}

	return <PlaylistContext value={value}>{children}</PlaylistContext>
}

export const usePlaylistContext = () => use(PlaylistContext)
