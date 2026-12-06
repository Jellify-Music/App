import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'

const closeContextSheet = mock(() => {})
const openAddToPlaylistSheet = mock((_params: unknown) => {})
const dispatch = mock((_action: unknown) => {})

mock.module('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
mock.module('../../../../Context/components', () => ({ default: () => null }))
mock.module('../../../../../stores/context', () => ({ closeContextSheet }))
mock.module('../../../../../stores/add-to-playlist', () => ({ openAddToPlaylistSheet }))
mock.module('../../../../../screens/navigation', () => ({ default: { dispatch } }))

const { default: AddToPlaylistRow } =
	await import('../../../../Context/components/playlist/add-to-playlist-row')
const { default: DeletePlaylistRow } =
	await import('../../../../Context/components/playlist/delete-playlist-row')

type RowProps = { label: string; onPress: () => void; imageProp: { iconName: string } }

const tracks = [{ Id: 't1' }, { Id: 't2' }]
const album = { Id: 'album' }
const playlist = { Id: 'playlist' }

beforeEach(() => {
	closeContextSheet.mockClear()
	openAddToPlaylistSheet.mockClear()
	dispatch.mockClear()
})

describe('AddToPlaylistRow', () => {
	it('closes the context sheet and opens the add to playlist sheet with the tracks and source', () => {
		const row = AddToPlaylistRow({ tracks, source: album }) as ReactElement<RowProps>
		expect(row.props.label).toBe('context.addToPlaylist')
		expect(row.props.imageProp.iconName).toBe('plus-circle-outline')
		row.props.onPress()
		expect(closeContextSheet).toHaveBeenCalledTimes(1)
		expect(openAddToPlaylistSheet).toHaveBeenCalledWith({ tracks, source: album })
	})

	it('passes no source for tracks', () => {
		const row = AddToPlaylistRow({ tracks, source: undefined }) as ReactElement<RowProps>
		row.props.onPress()
		expect(openAddToPlaylistSheet).toHaveBeenCalledWith({ tracks, source: undefined })
	})
})

describe('DeletePlaylistRow', () => {
	it('closes the context sheet and pushes DeletePlaylist with the playlist', () => {
		const row = DeletePlaylistRow({ playlist }) as ReactElement<RowProps>
		expect(row.props.label).toBe('context.deletePlaylist')
		expect(row.props.imageProp.iconName).toBe('delete')
		row.props.onPress()
		expect(closeContextSheet).toHaveBeenCalledTimes(1)
		expect(dispatch).toHaveBeenCalledWith({
			type: 'PUSH',
			payload: { name: 'DeletePlaylist', params: { playlist, onDelete: closeContextSheet } },
		})
	})
})
