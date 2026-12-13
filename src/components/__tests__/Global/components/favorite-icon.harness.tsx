import { useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import FavoriteIcon from '../../../Global/components/favorite-icon'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'
import { recordViewRefs } from '../../../../__tests__/support/view-refs'
import { sampleScale } from '../../../../__tests__/support/scale-samples'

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
		const { views, stop } = recordViewRefs((props) => typeof props.ref === 'function')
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
			const entering = await sampleScale(views[0]!, 1200)
			expect(Math.min(...entering)).toBeLessThan(0.5)
			expect(Math.max(...entering)).toBeGreaterThan(1.02)
			expect(entering.at(-1)).toBeCloseTo(1, 1)

			setItem(item(false))
			const leaving = await sampleScale(views[0]!, 700)
			expect(Math.min(...leaving)).toBeLessThan(0.1)
		} finally {
			stop()
		}
	})
})
