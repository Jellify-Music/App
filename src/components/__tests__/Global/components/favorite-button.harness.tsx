import { useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { FAVORITE_MUTATION_KEY } from '../../../../api/mutations/favorite'
import FavoriteButton from '../../../Global/components/favorite-button'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'
import { recordViewRefs } from '../../../../__tests__/support/view-refs'
import {
	bouncedIn,
	recordScaleWrites,
	scaleWritesOf,
} from '../../../../__tests__/support/scale-writes'

const item = (IsFavorite: boolean): BaseItemDto => ({
	Id: 'heart-bounce',
	UserData: { Key: 'heart-bounce', IsFavorite },
})

let setItem: (next: BaseItemDto) => void = () => {}

function Host() {
	const [current, setCurrent] = useState(item(false))
	setItem = setCurrent
	return <FavoriteButton item={current} />
}

describe('FavoriteButton', () => {
	afterEach(() => {
		useJellifyStore.getState().setUser(undefined)
	})

	it('bounces the heart in when the spinner hands back to it, and not when it first appears', async () => {
		useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
		const client = new QueryClient()
		const { views, stop } = recordViewRefs(
			(props) => props.layout === undefined,
			recordScaleWrites,
		)
		try {
			await render(
				<QueryClientProvider client={client}>
					<ThemeProvider>
						<Host />
					</ThemeProvider>
				</QueryClientProvider>,
			)
			await waitFor(() => expect(views.length).toBe(1))
			await new Promise((resolve) => setTimeout(resolve, 300))
			expect(bouncedIn(scaleWritesOf(views[0]!))).toBe(false)

			let finish: () => void = () => {}
			const pending = client
				.getMutationCache()
				.build(client, {
					mutationKey: FAVORITE_MUTATION_KEY,
					mutationFn: () => new Promise<void>((resolve) => (finish = resolve)),
				})
				.execute({ item: item(false) })
			await new Promise((resolve) => setTimeout(resolve, 200))
			expect(views.length).toBe(1)

			finish()
			await pending
			setItem(item(true))
			await waitFor(() => expect(views.length).toBe(2))
			await waitFor(() => expect(bouncedIn(scaleWritesOf(views[1]!))).toBe(true))
			// iOS reports the spring's target and Android the scale on screen, which gets there as it settles.
			await waitFor(() => expect(views[1]!.scale.x).toBe(1))
		} finally {
			stop()
		}
	})
})
