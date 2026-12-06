import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'

const goToScreenFromContextSheet = mock((_screen: unknown, _params: unknown) => {})
const closeContextSheet = mock(() => {})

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

const { default: ViewAlbumMenuRow } = await import('../../../../Context/components/album')

type RowProps = { label: string; onPress: () => void; imageProp: Record<string, unknown> }

const album = { Id: 'a1', Name: 'Album' }

beforeEach(() => {
	goToScreenFromContextSheet.mockClear()
	closeContextSheet.mockClear()
})

describe('ViewAlbumMenuRow', () => {
	it('labels the row with the album name and artwork', () => {
		const row = (ViewAlbumMenuRow({ album }) as ReactElement<RowProps>).props
		expect(row.label).toBe('context.goTo:Album')
		expect(row.imageProp.item).toBe(album)
	})

	it('uses the helper without a stack navigation', () => {
		;(ViewAlbumMenuRow({ album }) as ReactElement<RowProps>).props.onPress()
		expect(goToScreenFromContextSheet).toHaveBeenCalledWith('Album', { album })
		expect(closeContextSheet).not.toHaveBeenCalled()
	})

	it('closes the sheet and navigates the stack when one is passed', () => {
		const navigate = mock((_screen: unknown, _params: unknown) => {})
		const row = (
			ViewAlbumMenuRow({
				album,
				stackNavigation: { navigate } as never,
			}) as ReactElement<RowProps>
		).props
		row.onPress()
		expect(closeContextSheet).toHaveBeenCalledTimes(1)
		expect(navigate).toHaveBeenCalledWith('Album', { album })
		expect(goToScreenFromContextSheet).not.toHaveBeenCalled()
	})
})
