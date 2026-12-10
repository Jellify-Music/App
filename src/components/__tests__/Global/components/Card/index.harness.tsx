import { afterEach, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import ItemCard from '../../../../Global/components/Card'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import {
	longPress,
	press,
	recordPresses,
	stopRecordingPresses,
} from '../../../../../__tests__/support/press'

const album: BaseItemDto = { Id: 'album', Type: BaseItemKind.MusicAlbum, Name: 'Album' }
const artist: BaseItemDto = { Id: 'artist', Type: BaseItemKind.MusicArtist, Name: 'Artist' }

async function frameOf(element: React.ReactNode) {
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					view = node
				}}
				layout={{ alignSelf: 'flex-start' }}>
				{element}
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().width).toBeGreaterThan(0))
	return view!.getFrame()
}

afterEach(() => stopRecordingPresses())

describe('ItemCard', () => {
	for (const size of [84, 104, 144] as const) {
		it(`lays out a ${size}pt card with a caption of the same width`, async () => {
			const frame = await frameOf(
				<ItemCard item={album} size={size} caption='Caption' subCaption='Sub' />,
			)
			expect(frame.width).toBeCloseTo(size + 4, 0)
			expect(frame.height).toBeGreaterThan(size + 7)
		})
	}

	it('uses size 104 by default and reserves the sub caption line without one', async () => {
		const withSub = await frameOf(<ItemCard item={artist} caption='Caption' subCaption='Sub' />)
		const without = await frameOf(<ItemCard item={artist} caption='Caption' />)
		expect(withSub.width).toBeCloseTo(104 + 4, 0)
		expect(without.height).toBeGreaterThan(0)
		expect(Math.abs(withSub.height - without.height)).toBeLessThan(8)
	})

	it('renders no caption block without a caption', async () => {
		const captioned = await frameOf(<ItemCard item={album} caption='Caption' />)
		const bare = await frameOf(<ItemCard item={album} />)
		expect(bare.height).toBeCloseTo(104 + 7, 0)
		expect(captioned.height).toBeGreaterThan(bare.height)
	})

	it('calls onPress on a short press and onLongPress instead after holding', async () => {
		recordPresses()
		const onPress = fn()
		const onLongPress = fn()
		await frameOf(<ItemCard item={album} onPress={onPress} onLongPress={onLongPress} />)

		press('')
		expect(onPress).toHaveBeenCalledTimes(1)
		expect(onLongPress).toHaveBeenCalledTimes(0)

		await longPress('')
		expect(onLongPress).toHaveBeenCalledTimes(1)
		expect(onPress).toHaveBeenCalledTimes(1)
	})
})
