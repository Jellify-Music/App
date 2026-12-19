import { describe, expect, it, mock } from 'bun:test'
import { APP_ICONS } from '../../../../../../configs/styling/icon'
import {
	findActiveIcon,
	selectAppIcon,
} from '../../../../../Settings/components/settings/AppIcon/selection'

const [defaultIcon, transIcon, prideIcon] = APP_ICONS as [
	(typeof APP_ICONS)[number],
	(typeof APP_ICONS)[number],
	(typeof APP_ICONS)[number],
]

function handlers(setIcon: (nativeName: string) => Promise<void>) {
	return {
		setSelected: mock(),
		setIcon: mock(setIcon),
		onSuccess: mock(),
		onError: mock(),
	}
}

describe('app icon config', () => {
	it('lists Default, Trans and Pride with their labels', () => {
		expect(APP_ICONS.map(({ value, label }) => [value, label])).toEqual([
			['Default', 'Jellify'],
			['Trans', 'Trans'],
			['Pride', 'Pride'],
		])
	})
})

describe('findActiveIcon', () => {
	it('maps native names to icon values', () => {
		expect(findActiveIcon('Default')).toBe('Default')
		expect(findActiveIcon(transIcon.nativeName)).toBe('Trans')
		expect(findActiveIcon(prideIcon.nativeName)).toBe('Pride')
	})

	it('returns undefined for an unknown native name', () => {
		expect(findActiveIcon('Unknown')).toBeUndefined()
	})
})

describe('selectAppIcon', () => {
	it('does nothing when the icon is already selected', () => {
		const h = handlers(async () => {})
		expect(selectAppIcon(defaultIcon, 'Default', h)).toBeUndefined()
		expect(h.setSelected).not.toHaveBeenCalled()
		expect(h.setIcon).not.toHaveBeenCalled()
	})

	it('selects optimistically and sets the native icon', async () => {
		const h = handlers(async () => {})
		const result = selectAppIcon(transIcon, 'Default', h)
		expect(h.setSelected).toHaveBeenCalledWith('Trans')
		expect(h.setIcon).toHaveBeenCalledWith(transIcon.nativeName)
		await result
		expect(h.onSuccess).toHaveBeenCalledTimes(1)
		expect(h.onError).not.toHaveBeenCalled()
		expect(h.setSelected).toHaveBeenCalledTimes(1)
	})

	it('reverts to the previous selection and reports the error when setting fails', async () => {
		const error = new Error('boom')
		const h = handlers(async () => {
			throw error
		})
		await selectAppIcon(prideIcon, 'Trans', h)
		expect(h.onError).toHaveBeenCalledWith(error)
		expect(h.onSuccess).not.toHaveBeenCalled()
		expect(h.setSelected.mock.calls).toEqual([['Pride'], ['Trans']])
	})
})
