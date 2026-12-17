import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'

const { storage, mmkvStateStorage, stateStorage } = await import('../storage')
const {
	STORAGE_SCHEMA_VERSIONS,
	clearAllVersionedStorage,
	createVersionedMmkvStorage,
	migrateStorageIfNeeded,
} = await import('../versioned-storage')
const { createJSONStorage, persist } = await import('zustand/middleware')
const { createStore } = await import('zustand/vanilla')

afterEach(() => {
	mock.restore()
})

beforeEach(() => {
	storage.clearAll()
	spyOn(console, 'log').mockImplementation(() => {})
})

describe('storage', () => {
	it('opens a single default instance', () => {
		expect(storage.id).toBe('mmkv.default')
		expect(stateStorage).toBe(mmkvStateStorage)
	})

	it('round trips strings', () => {
		mmkvStateStorage.setItem('key', 'value')
		expect(storage.getString('key')).toBe('value')
		expect(mmkvStateStorage.getItem('key')).toBe('value')
		mmkvStateStorage.removeItem('key')
		expect(mmkvStateStorage.getItem('key')).toBeNull()
	})

	it('returns null for missing keys', () => {
		expect(mmkvStateStorage.getItem('missing')).toBeNull()
	})

	it('persists zustand stores as {state, version} JSON under the store name', () => {
		const store = createStore(
			persist(() => ({ theme: 'system' }), {
				name: 'app-settings-storage',
				version: 1,
				storage: createJSONStorage(() => mmkvStateStorage),
			}),
		)
		store.setState({ theme: 'dark' })
		expect(JSON.parse(storage.getString('app-settings-storage')!)).toEqual({
			state: { theme: 'dark' },
			version: 1,
		})
	})
})

describe('versioned storage', () => {
	it('uses version 2 for the player queue', () => {
		expect(STORAGE_SCHEMA_VERSIONS).toEqual({ 'player-queue-storage': 2 })
	})

	it('clears a store whose stored version differs', () => {
		storage.set('player-queue-storage', 'stale')
		storage.set('storage-schema-version:player-queue-storage', 1)
		migrateStorageIfNeeded('player-queue-storage', storage)
		expect(storage.contains('player-queue-storage')).toBe(false)
		expect(storage.getNumber('storage-schema-version:player-queue-storage')).toBe(2)
		expect(console.log).toHaveBeenCalledWith(
			'[Storage] Migrated player-queue-storage from v1 to v2',
		)
	})

	it('clears a store with no stored version and logs v0', () => {
		storage.set('player-queue-storage', 'stale')
		migrateStorageIfNeeded('player-queue-storage', storage)
		expect(storage.contains('player-queue-storage')).toBe(false)
		expect(console.log).toHaveBeenCalledWith(
			'[Storage] Migrated player-queue-storage from v0 to v2',
		)
	})

	it('keeps a store whose stored version is current', () => {
		storage.set('player-queue-storage', 'fresh')
		storage.set('storage-schema-version:player-queue-storage', 2)
		migrateStorageIfNeeded('player-queue-storage', storage)
		expect(storage.getString('player-queue-storage')).toBe('fresh')
		expect(console.log).not.toHaveBeenCalled()
	})

	it('defaults unlisted stores to version 1', () => {
		storage.set('other', 'x')
		storage.set('storage-schema-version:other', 1)
		migrateStorageIfNeeded('other', storage)
		expect(storage.getString('other')).toBe('x')
	})

	it('migrates once on creation and returns a working adapter', () => {
		storage.set('player-queue-storage', 'stale')
		const versioned = createVersionedMmkvStorage('player-queue-storage')
		expect(storage.contains('player-queue-storage')).toBe(false)
		expect(versioned.getItem('player-queue-storage')).toBeNull()
		versioned.setItem('player-queue-storage', 'new')
		expect(versioned.getItem('player-queue-storage')).toBe('new')
		versioned.removeItem('player-queue-storage')
		expect(versioned.getItem('player-queue-storage')).toBeNull()
	})

	it('clears all versioned storage', () => {
		storage.set('player-queue-storage', 'x')
		storage.set('storage-schema-version:player-queue-storage', 2)
		storage.set('keep', 'y')
		clearAllVersionedStorage()
		expect(storage.getAllKeys()).toEqual(['keep'])
		expect(console.log).toHaveBeenCalledWith('[Storage] Cleared all versioned storage')
	})
})
