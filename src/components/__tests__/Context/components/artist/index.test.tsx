import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'

const goToScreenFromContextSheet = mock((_screen: unknown, _params: unknown) => {})
const closeContextSheet = mock(() => {})
let artist: { Id: string; Name: string } | undefined

mock.module('react-i18next', () => ({
	useTranslation: () => ({
		t: (key: string, options?: { name?: string }) => `${key}:${options?.name}`,
	}),
}))
mock.module('../../../../Context/components', () => ({ default: () => null }))
mock.module('../../../../Context/utils/navigation', () => ({
	default: goToScreenFromContextSheet,
}))
mock.module('../../../../../stores/context', () => ({ closeContextSheet }))
mock.module('../../../../../api/queries/artist', () => ({ useArtist: () => ({ data: artist }) }))

const { default: ArtistMenuRows } = await import('../../../../Context/components/artist')

type RowProps = {
	label: string
	onPress: () => void
	imageProp: { circular?: boolean; item?: unknown }
}
type ArtistRowProps = { artistId: string; stackNavigation?: unknown }

const rowElements = (stackNavigation?: unknown) => {
	const root = ArtistMenuRows({
		artistIds: ['a1', 'a2'],
		stackNavigation: stackNavigation as never,
	}) as ReactElement<{ children: ReactElement<ArtistRowProps>[] }>
	return root.props.children
}

const renderRow = (element: ReactElement<ArtistRowProps>) =>
	(element.type as (props: ArtistRowProps) => ReactElement<RowProps> | null)(element.props)

beforeEach(() => {
	goToScreenFromContextSheet.mockClear()
	closeContextSheet.mockClear()
	artist = { Id: 'a1', Name: 'Artist' }
})

describe('ArtistMenuRows', () => {
	it('renders one row per artist id', () => {
		expect(rowElements()).toHaveLength(2)
	})

	it('renders nothing until the artist loads', () => {
		artist = undefined
		expect(renderRow(rowElements()[0]!)).toBeNull()
	})

	it('labels the row with the artist name and circular artwork', () => {
		const row = renderRow(rowElements()[0]!)!.props
		expect(row.label).toBe('context.goTo:Artist')
		expect(row.imageProp.circular).toBe(true)
		expect(row.imageProp.item).toBe(artist)
	})

	it('uses the helper without a stack navigation', () => {
		renderRow(rowElements()[0]!)!.props.onPress()
		expect(goToScreenFromContextSheet).toHaveBeenCalledWith('Artist', { artist })
	})

	it('closes the sheet and navigates the stack when one is passed', () => {
		const navigate = mock((_screen: unknown, _params: unknown) => {})
		renderRow(rowElements({ navigate })[0]!)!.props.onPress()
		expect(closeContextSheet).toHaveBeenCalledTimes(1)
		expect(navigate).toHaveBeenCalledWith('Artist', { artist })
		expect(goToScreenFromContextSheet).not.toHaveBeenCalled()
	})
})
