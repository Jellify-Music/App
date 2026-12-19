import { describe, expect, it } from 'nitro-ui-harness'
import { storage, mmkvStateStorage } from '../storage'
import {
	STORAGE_SCHEMA_VERSIONS,
	clearAllVersionedStorage,
	createVersionedMmkvStorage,
} from '../versioned-storage'

describe('native MMKV storage', () => {
	it('uses the default instance', () => {
		expect(storage.id).toBe('mmkv.default')
	})

	it('round trips strings and returns null for missing keys', () => {
		mmkvStateStorage.removeItem('harness-key')
		expect(mmkvStateStorage.getItem('harness-key')).toBeNull()
		mmkvStateStorage.setItem('harness-key', '{"state":{"a":1},"version":1}')
		expect(mmkvStateStorage.getItem('harness-key')).toBe('{"state":{"a":1},"version":1}')
		mmkvStateStorage.removeItem('harness-key')
		expect(mmkvStateStorage.getItem('harness-key')).toBeNull()
	})

	it('clears a stale player queue and records the schema version', () => {
		storage.set('storage-schema-version:player-queue-storage', 1)
		storage.set('player-queue-storage', 'stale')
		createVersionedMmkvStorage('player-queue-storage')
		expect(storage.getString('player-queue-storage')).toBeUndefined()
		expect(storage.getNumber('storage-schema-version:player-queue-storage')).toBe(
			STORAGE_SCHEMA_VERSIONS['player-queue-storage'],
		)
	})

	it('keeps a player queue stored at the current version', () => {
		storage.set('storage-schema-version:player-queue-storage', 2)
		storage.set('player-queue-storage', 'fresh')
		createVersionedMmkvStorage('player-queue-storage')
		expect(storage.getString('player-queue-storage')).toBe('fresh')
		clearAllVersionedStorage()
		expect(storage.contains('player-queue-storage')).toBe(false)
		expect(storage.contains('storage-schema-version:player-queue-storage')).toBe(false)
	})
})
