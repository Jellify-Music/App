import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'

const addFavorite = mock((_variables: unknown) => {})
const removeFavorite = mock((_variables: unknown) => {})
let isFavorite = false
let isPending = false

mock.module('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
mock.module('../../../../Context/components', () => ({ default: () => null }))
mock.module('../../../../../api/queries/user-data', () => ({
	useIsFavorite: () => ({ data: isFavorite }),
}))
mock.module('../../../../../api/mutations/favorite', () => ({
	useAddFavorite: () => ({ mutate: addFavorite, isPending }),
	useRemoveFavorite: () => ({ mutate: removeFavorite, isPending }),
}))

const { default: FavoriteContextMenuRow } = await import('../../../../Context/components/user-data')

type RowProps = {
	label: string
	disabled: boolean
	onPress: () => void
	imageProp: unknown
}

const item = { Id: 't1' }

const render = (): RowProps => {
	const outer = FavoriteContextMenuRow({ item }) as ReactElement<{ item: unknown }>
	const inner = (outer.type as (props: { item: unknown }) => ReactElement<RowProps>)(outer.props)
	return inner.props
}

beforeEach(() => {
	addFavorite.mockClear()
	removeFavorite.mockClear()
	isFavorite = false
	isPending = false
})

describe('FavoriteContextMenuRow', () => {
	it('adds to favourites with the outline heart', () => {
		const row = render()
		expect(row.label).toBe('context.addToFavorites')
		expect(row.imageProp).toEqual({ iconName: 'heart-outline' })
		row.onPress()
		expect(addFavorite).toHaveBeenCalledWith({ item })
	})

	it('removes from favourites with the filled heart', () => {
		isFavorite = true
		const row = render()
		expect(row.label).toBe('context.removeFromFavorites')
		expect(row.imageProp).toEqual({ iconName: 'heart' })
		row.onPress()
		expect(removeFavorite).toHaveBeenCalledWith({ item })
	})

	it('is disabled while the mutation is pending', () => {
		isPending = true
		expect(render().disabled).toBe(true)
		isFavorite = true
		expect(render().disabled).toBe(true)
	})
})
