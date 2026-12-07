import type { UseQueryResult } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { createRef } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import '../../../i18n'
import { labelWithText } from '../../../__tests__/support/labels'
import Playlists from '../../Playlists/component'
import { ThemeProvider } from '../../../theme/ThemeProvider'

const query = (data: BaseItemDto[] | undefined, isFetching: boolean) =>
	({ data, isFetching, refetch: async () => {} }) as unknown as UseQueryResult<
		BaseItemDto[],
		unknown
	>

describe('Playlists', () => {
	for (const [state, data, isFetching] of [
		['empty', [], false],
		['loading', undefined, true],
	] as const) {
		it(`shows "No playlists" at the top of the list when ${state}`, async () => {
			const box = createRef<ViewRef>()
			await render(
				<ThemeProvider>
					<View ref={box} layout={{ width: 300, height: 400 }}>
						<Playlists query={query(data as BaseItemDto[] | undefined, isFetching)} />
					</View>
				</ThemeProvider>,
			)
			await waitFor(() => {
				const label = labelWithText('No playlists')
				expect(label).toBeTruthy()
				const text = label!.getFrameInWindow()
				const origin = box.current!.getFrameInWindow()
				expect(text.height).toBeGreaterThan(10)
				expect(text.y - origin.y).toBeLessThan(1)
				const parent = (label!.parent as ViewRef).getFrameInWindow()
				expect(parent.height).toBeGreaterThanOrEqual(text.height - 0.5)
				expect(text.x + text.width / 2).toBeCloseTo(parent.x + parent.width / 2, 0)
			})
		})
	}
})
