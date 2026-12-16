import { create } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import type { JellifyLibrary } from '../../types/JellifyLibrary'
import type { JellyfinServer } from '../../types/JellyfinServer'
import type { JellifyUser } from '../../types/JellifyUser'
import { createJSONStorage, devtools, persist } from 'zustand/middleware'
import { mmkvStateStorage, storage } from '../../constants/storage'
import { MMKVStorageKeys } from '../../enums/mmkv-storage-keys'
import { Api } from '@jellyfin/sdk'
import { JellyfinInfo } from '../../api/info'
import AXIOS_INSTANCE from '../../configs/networking/axios.config'
import { queryClient } from '../../api/client'
import type JellifyStore from './types'
import { setServer, setUser } from './utils/set'
import { clearImageCache } from '../../services/storage/images'
import { clearHeldFavorites } from '../../api/mutations/favorite/utils/now-playing-guard'

const useJellifyStore = create<JellifyStore>()(
	devtools(
		persist(
			(set, get) => ({
				server: storage.getString(MMKVStorageKeys.Server)
					? (JSON.parse(storage.getString(MMKVStorageKeys.Server)!) as JellyfinServer)
					: undefined,

				setServer: setServer(set, get),

				user: storage.getString(MMKVStorageKeys.User)
					? (JSON.parse(storage.getString(MMKVStorageKeys.User)!) as JellifyUser)
					: undefined,

				setUser: setUser(set),

				library: storage.getString(MMKVStorageKeys.Library)
					? (JSON.parse(storage.getString(MMKVStorageKeys.Library)!) as JellifyLibrary)
					: undefined,

				setLibrary: (library: JellifyLibrary | undefined) => set({ library }),

				migratedToNitroPlayer: false,
				setMigratedToNitroPlayer: (migrated: boolean) =>
					set({ migratedToNitroPlayer: migrated }),
			}),
			{
				name: 'jellify-context-storage',
				storage: createJSONStorage(() => mmkvStateStorage),
			},
		),
	),
)

export const useJellifyUser: () => [
	user: JellifyUser | undefined,
	setUser: (user: JellifyUser | undefined) => void,
] = () => {
	return useJellifyStore(useShallow((state) => [state.user, state.setUser] as const))
}

export const useJellifyLibrary: () => [
	library: JellifyLibrary | undefined,
	setLibrary: (library: JellifyLibrary | undefined) => void,
] = () => {
	return useJellifyStore(useShallow((state) => [state.library, state.setLibrary] as const))
}

export const useApi: () => Api | undefined = () => {
	const [serverUrl, userAccessToken] = useJellifyStore(
		useShallow((state) => [state.server?.url, state.user?.accessToken] as const),
	)

	return !serverUrl
		? undefined
		: JellyfinInfo.createApi(serverUrl, userAccessToken, AXIOS_INSTANCE)
}

export const useSignOut = () => {
	const [setServer, setUser, setLibrary] = useJellifyStore(
		useShallow((state) => [state.setServer, state.setUser, state.setLibrary]),
	)

	return () => {
		setServer(undefined)
		setUser(undefined)
		setLibrary(undefined)

		queryClient.clear()

		storage.clearAll()
		clearHeldFavorites()

		clearImageCache()
	}
}

export default useJellifyStore
