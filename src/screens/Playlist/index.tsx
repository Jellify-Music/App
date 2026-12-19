import type { BaseStackParamList } from '../types'
import type { RouteProp } from '@react-navigation/core'
import React from 'react'
import Playlist from '../../components/Playlist/index'
import { PlaylistProvider } from '../../providers/Playlist'

export function PlaylistScreen({
	route,
}: {
	route: RouteProp<BaseStackParamList, 'Playlist'>
}): React.JSX.Element {
	return (
		<PlaylistProvider playlist={route.params.playlist} canEdit={route.params.canEdit}>
			<Playlist />
		</PlaylistProvider>
	)
}
