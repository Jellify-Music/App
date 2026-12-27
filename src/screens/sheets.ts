import { useState } from 'react'
import { CommonActions, StackActions } from '@react-navigation/core'
import navigationRef from './navigation'
import type { RootStackParamList } from './types'
import usePlayerStore from '../stores/player'
import useAddToPlaylistSheetStore from '../stores/add-to-playlist'
import useAudioSpecsSheetStore from '../stores/audio-specs'
import useAudioOutputSheetStore, { closeAudioOutputSheet } from '../stores/audio-output'

type SheetRoute = Extract<
	keyof RootStackParamList,
	'Player' | 'AddToPlaylist' | 'AudioSpecs' | 'AudioOutput' | 'MultipleArtists'
>

type Sheet = {
	route: SheetRoute
	isOpen: () => boolean
	close: () => void
	subscribe: (listener: () => void) => () => void
}

/**
 * The sheets opened by setting a store rather than navigating, in the order they stack. Each is a
 * native sheet on the root stack, pushed while its store is set and removed when it's cleared.
 */
const SHEETS: Sheet[] = [
	{
		route: 'Player',
		isOpen: () => usePlayerStore.getState().isPlayerOpen,
		close: () => usePlayerStore.getState().setPlayerOpen(false),
		subscribe: usePlayerStore.subscribe,
	},
	{
		route: 'MultipleArtists',
		isOpen: () => !!usePlayerStore.getState().multipleArtists,
		close: () => usePlayerStore.getState().setMultipleArtists(undefined),
		subscribe: usePlayerStore.subscribe,
	},
	{
		route: 'AddToPlaylist',
		isOpen: () => !!useAddToPlaylistSheetStore.getState().params,
		close: () => useAddToPlaylistSheetStore.setState({ params: undefined }),
		subscribe: useAddToPlaylistSheetStore.subscribe,
	},
	{
		route: 'AudioSpecs',
		isOpen: () => !!useAudioSpecsSheetStore.getState().params,
		close: () => useAudioSpecsSheetStore.setState({ params: undefined }),
		subscribe: useAudioSpecsSheetStore.subscribe,
	},
	{
		route: 'AudioOutput',
		isOpen: () => useAudioOutputSheetStore.getState().isOpen,
		close: closeAudioOutputSheet,
		subscribe: useAudioOutputSheetStore.subscribe,
	},
]

const findRoute = (route: SheetRoute) =>
	navigationRef.getRootState()?.routes.find((r) => r.name === route)

function syncRoutes() {
	if (!navigationRef.isReady()) return
	for (const sheet of SHEETS) {
		const route = findRoute(sheet.route)
		if (sheet.isOpen() && !route) navigationRef.dispatch(StackActions.push(sheet.route))
		else if (!sheet.isOpen() && route)
			navigationRef.dispatch({
				...CommonActions.goBack(),
				source: route.key,
				target: navigationRef.getRootState()!.key,
			})
	}
}

function syncStores() {
	for (const sheet of SHEETS) if (sheet.isOpen() && !findRoute(sheet.route)) sheet.close()
}

/**
 * Keeps the sheet routes and their stores in step: a store opening or closing pushes or removes
 * its sheet, and a sheet dismissed natively (dragged down, Back, tapping outside) clears its store.
 * Call once the navigation container is ready.
 */
export function bindSheetRoutes(): () => void {
	const stores = new Set(SHEETS.map((sheet) => sheet.subscribe))
	const unsubscribes = [...stores].map((subscribe) => subscribe(syncRoutes))
	unsubscribes.push(navigationRef.addListener('state', syncStores))
	syncRoutes()
	return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
}

/** The last defined `value`, so a sheet keeps its content while it animates shut. */
export function useLastDefined<T>(value: T | undefined): T | undefined {
	const [last, setLast] = useState(value)
	if (value !== undefined && value !== last) setLast(value)
	return value ?? last
}
