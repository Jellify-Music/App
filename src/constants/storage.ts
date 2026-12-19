import { MMKV } from 'nitro-mmkv'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import type { AsyncStorage as TanstackAsyncStorage } from '@tanstack/react-query-persist-client'
import type { StateStorage } from 'zustand/middleware'

export const storage = new MMKV()

const mmkvStorageFunctions = {
	setItem: (key: string, value: string) => {
		storage.set(key, value)
	},
	getItem: (key: string) => {
		const value = storage.getString(key)
		return value === undefined ? null : value
	},
	removeItem: (key: string) => {
		storage.remove(key)
	},
}

const clientStorage: TanstackAsyncStorage<string> = mmkvStorageFunctions

export const queryClientPersister = createAsyncStoragePersister({
	storage: clientStorage,
})

export const stateStorage: StateStorage = mmkvStorageFunctions

export const mmkvStateStorage: StateStorage = mmkvStorageFunctions
