import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import HorizontalCardList from '../../../Global/components/horizontal-list'
import ItemCard from '../../../Global/components/Card'
import type { CardSizeToken } from '../../../Global/components/Card/types'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { textMeasurementRounding } from '../../../../theme/tokens'
import {
	recordPresses,
	stopRecordingPresses,
	viewOfTestID,
} from '../../../../__tests__/support/press'

const artists: BaseItemDto[] = ['a', 'b', 'c'].map((id) => ({
	Id: id,
	Type: BaseItemKind.MusicArtist,
	Name: `Artist ${id}`,
}))

type Card = { size?: CardSizeToken; caption?: string; subCaption?: (index: number) => string }

async function frameOf(element: React.ReactNode, fill = false) {
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					view = node
				}}
				layout={fill ? { width: 360 } : { alignSelf: 'flex-start' }}>
				{element}
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().width).toBeGreaterThan(0))
	return view!.getFrame()
}

const rowFrame = ({ size, caption, subCaption }: Card) =>
	frameOf(
		<HorizontalCardList
			data={artists}
			slice={false}
			renderItem={({ item, index }) => (
				<ItemCard
					testID={`card-${index}`}
					item={item}
					size={size}
					caption={caption}
					subCaption={subCaption?.(index)}
				/>
			)}
		/>,
		true,
	)

const cardFrame = ({ size, caption, subCaption }: Card) =>
	frameOf(
		<ItemCard item={artists[0]!} size={size} caption={caption} subCaption={subCaption?.(0)} />,
	)

afterEach(() => stopRecordingPresses())

const line = Platform.OS === 'ios' ? textMeasurementRounding(22) : 22

describe('HorizontalCardList', () => {
	const rows: [string, Card, number][] = [
		[
			'size 10 with a subcaption',
			{ caption: 'Name', subCaption: () => 'Genre' },
			113 + 2 * line,
		],
		['size 10 without a subcaption', { caption: 'Name' }, 113 + line + 18],
		[
			'size 8 with a subcaption',
			{ size: '8', caption: 'Name', subCaption: () => 'Genre' },
			93 + 2 * line,
		],
		['size 8 without a subcaption', { size: '8', caption: 'Name' }, 93 + line + 18],
		[
			'size 12 with a subcaption',
			{ size: '12', caption: 'Name', subCaption: () => 'Genre' },
			153 + 2 * line,
		],
		['cards without a caption', {}, 111],
	]

	for (const [name, card, height] of rows) {
		it(`is as tall as its cards: ${name}`, async () => {
			const row = await rowFrame(card)
			const single = await cardFrame(card)
			expect(row.height).toBeCloseTo(height, 0)
			expect(row.height).toBeCloseTo(single.height, 0)
		})
	}

	it('fits the tallest card when only some cards have a subcaption', async () => {
		const mixed = await rowFrame({
			caption: 'Name',
			subCaption: (index) => (index === 2 ? 'Genre' : ''),
		})
		expect(mixed.height).toBeCloseTo(113 + 2 * line, 0)
	})

	it('lays the cards out inside the row', async () => {
		recordPresses()
		let list: ViewRef | null = null
		await render(
			<ThemeProvider>
				<View
					ref={(node) => {
						list = node
					}}
					layout={{ width: 360 }}>
					<HorizontalCardList
						data={artists}
						slice={false}
						renderItem={({ item, index }) => (
							<ItemCard
								testID={`card-${index}`}
								item={item}
								size='8'
								caption='Name'
							/>
						)}
					/>
				</View>
			</ThemeProvider>,
		)
		await waitFor(() =>
			expect(viewOfTestID('card-0')?.getFrame().width ?? 0).toBeGreaterThan(0),
		)
		const row = list!.getFrameInWindow()
		const artwork = viewOfTestID('card-0')!.getFrameInWindow()
		expect(artwork.y - row.y).toBeCloseTo(7, 0)
		expect(artwork.height).toBeCloseTo(84, 0)
		expect(row.height).toBeCloseTo(93 + line + 18, 0)
	})

	it('has no height without items', async () => {
		let view: ViewRef | null = null
		await render(
			<ThemeProvider>
				<View
					ref={(node) => {
						view = node
					}}
					layout={{ width: 360 }}>
					<HorizontalCardList
						data={[]}
						slice={false}
						renderItem={({ item }) => <ItemCard item={item} caption='Name' />}
					/>
				</View>
			</ThemeProvider>,
		)
		await waitFor(() => expect(view!.getFrame().width).toBeGreaterThan(0))
		expect(view!.getFrame().height).toBe(0)
	})

	it('measures the card height once per data, not on every render', async () => {
		const tracked = Array.from({ length: 15 }, (_, index) => ({
			Id: `t${index}`,
			Type: BaseItemKind.MusicArtist,
			Name: `Artist ${index}`,
		}))
		recordPresses()
		let calls = 0
		const row = (data: BaseItemDto[]) => (
			<ThemeProvider>
				<View layout={{ width: 360 }}>
					<HorizontalCardList
						data={data}
						slice={false}
						renderItem={({ item, index }) => {
							calls++
							return <ItemCard testID={`row-${index}`} item={item} caption='Name' />
						}}
					/>
				</View>
			</ThemeProvider>
		)
		const result = await render(row(tracked))
		await waitFor(() => expect(viewOfTestID('row-0')?.getFrame().width ?? 0).toBeGreaterThan(0))
		const mounted = calls
		for (let i = 0; i < 5; i++) await result.rerender(row(tracked))
		const perRerender = (calls - mounted) / 5
		expect(perRerender).toBeLessThan(tracked.length)
	})
})
