import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import Root from '../..'
import { queryClient } from '../../../api/client'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openRoot() {
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={queryClient}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
}

afterEach(() => {
	useJellifyStore.getState().setUser(undefined)
})

describe('Ota sheet', () => {
	it('opens without params and dismisses', async () => {
		await openRoot()
		navigationRef.navigate('Ota')
		await waitFor(() => expect(currentRouteName()).toBe('Ota'))
		expect(navigationRef.getCurrentRoute()?.params).toBeUndefined()
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	})

	it('opens for a pull request build and dismisses', async () => {
		await openRoot()
		navigationRef.dispatch(CommonActions.navigate('Ota', { pullRequest: true }))
		await waitFor(() => expect(currentRouteName()).toBe('Ota'))
		expect(navigationRef.getCurrentRoute()?.params).toEqual({ pullRequest: true })
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	})
})
