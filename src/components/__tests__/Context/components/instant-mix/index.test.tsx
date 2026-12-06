import { describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'

const goToScreenFromContextSheet = mock((_screen: unknown, _params: unknown) => {})

mock.module('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
mock.module('../../../../Context/components', () => ({ default: () => null }))
mock.module('../../../../Context/utils/navigation', () => ({
	default: goToScreenFromContextSheet,
}))

const { default: ViewInstantMixMenuRow } =
	await import('../../../../Context/components/instant-mix')

type RowProps = { label: string; onPress: () => void; imageProp: unknown }

describe('ViewInstantMixMenuRow', () => {
	it('goes to the InstantMix screen through the helper', () => {
		const item = { Id: 't1' }
		const row = (ViewInstantMixMenuRow({ item }) as ReactElement<RowProps>).props
		expect(row.label).toBe('context.goToMix')
		expect(row.imageProp).toEqual({ iconName: 'access-point', color: 'success' })
		row.onPress()
		expect(goToScreenFromContextSheet).toHaveBeenCalledWith('InstantMix', { item })
	})
})
