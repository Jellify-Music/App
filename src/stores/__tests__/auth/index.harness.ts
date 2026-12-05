import { afterAll, describe, expect, it } from 'nitro-ui-harness'
import { storage } from '../../../constants/storage'
import useJellifyStore from '../../auth'

const server = { url: 'https://jellyfin.jellify.app', address: 'jellyfin.jellify.app' }
const user = { id: 'u1', name: 'jerry', accessToken: 'tok' }

describe('auth store persistence on native MMKV', () => {
	const previous = storage.getString('jellify-context-storage')

	afterAll(async () => {
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('persists server, user and library in the upstream shape', () => {
		const { setServer, setUser, setLibrary } = useJellifyStore.getState()
		setServer({ ...server, publicSystemInfo: {} })
		setUser(user)
		setLibrary({ musicLibraryId: 'lib1' })

		const persisted = JSON.parse(storage.getString('jellify-context-storage')!)
		expect(persisted.version).toBe(0)
		expect(persisted.state.server).toEqual(server)
		expect(persisted.state.user).toEqual(user)
		expect(persisted.state.library).toEqual({ musicLibraryId: 'lib1' })
		expect(persisted.state.migratedToNitroPlayer).toBe(false)
	})

	it('rehydrates the stored state', async () => {
		const stored = storage.getString('jellify-context-storage')!
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		storage.set('jellify-context-storage', stored)
		await useJellifyStore.persist.rehydrate()
		expect(useJellifyStore.getState().server).toEqual(server)
		expect(useJellifyStore.getState().user).toEqual(user)
		expect(useJellifyStore.getState().library).toEqual({ musicLibraryId: 'lib1' })
	})
})
