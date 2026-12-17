import type { JellyfinServer } from '../../types/JellyfinServer'
import type { PublicSystemInfo } from '@jellyfin/sdk/lib/generated-client/models/public-system-info'
import type { JellifyUser } from '../../types/JellifyUser'
import type { JellifyLibrary } from '../../types/JellifyLibrary'
import type { StateCreator } from 'zustand'

export type SetJellyfinServerParams = JellyfinServer & {
	publicSystemInfo: PublicSystemInfo
}

export type SetServerParams = SetJellyfinServerParams | undefined

type JellifyStoreMutators = [['zustand/devtools', never], ['zustand/persist', unknown]]

type JellifyStoreCreator = StateCreator<JellifyStore, JellifyStoreMutators>

export type JellifyStoreSet = Parameters<JellifyStoreCreator>[0]
export type JellifyStoreGet = Parameters<JellifyStoreCreator>[1]

export type JellifyStore = {
	server: JellyfinServer | undefined
	setServer: (params: SetServerParams) => void

	user: JellifyUser | undefined
	setUser: (user: JellifyUser | undefined) => void

	library: JellifyLibrary | undefined
	setLibrary: (library: JellifyLibrary | undefined) => void

	migratedToNitroPlayer: boolean
	setMigratedToNitroPlayer: (migrated: boolean) => void
}

export type { JellifyStore as default }
