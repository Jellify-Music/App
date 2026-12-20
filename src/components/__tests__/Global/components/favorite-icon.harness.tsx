import { useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import FavoriteIcon from '../../../Global/components/favorite-icon'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'
import { recordViewRefs } from '../../../../__tests__/support/view-refs'
import {
	bouncedIn,
	bouncedOut,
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
	return <FavoriteIcon item={current} />
}

describe('FavoriteIcon', () => {
	afterEach(() => {
		useJellifyStore.getState().setUser(undefined)
	})

	it('bounces the heart in when favourited and out when unfavourited', async () => {
		useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
		const { views, stop } = recordViewRefs(
			(props) => typeof props.ref === 'function',
			recordScaleWrites,
		)
		try {
			await render(
				<QueryClientProvider client={new QueryClient()}>
					<ThemeProvider>
						<Host />
					</ThemeProvider>
				</QueryClientProvider>,
			)
			expect(views.length).toBe(0)

			setItem(item(true))
			await waitFor(() => expect(views.length).toBe(1))
			expect(bouncedIn(scaleWritesOf(views[0]!))).toBe(true)
			expect(bouncedOut(scaleWritesOf(views[0]!))).toBe(false)

			setItem(item(false))
			await waitFor(() => expect(bouncedOut(scaleWritesOf(views[0]!))).toBe(true))
		} finally {
			stop()
		}
	})
})
