import { describe, expect, it, render } from 'nitro-ui-harness'
import { Text, View, type ViewRef } from 'nitro-ui-renderer'

describe('accessibility props', () => {
	it('exposes testID, accessibilityLabel and accessible on a View', async () => {
		let view: ViewRef | undefined
		await render(
			<View
				ref={(node) => {
					view = node ?? undefined
				}}
				testID='server_address_screen'
				accessibilityLabel='Server address'
				accessible
			/>,
		)
		expect(view?.testID).toBe('server_address_screen')
		expect(view?.accessibilityLabel).toBe('Server address')
		expect(view?.accessible).toBe(true)
	})

	it('exposes testID on a Text', async () => {
		let view: { testID?: string } | undefined
		await render(
			<Text
				ref={(node) => {
					view = node ?? undefined
				}}
				testID='jellify-version-text'>
				1.0
			</Text>,
		)
		expect(view?.testID).toBe('jellify-version-text')
	})

	it('updates and clears the props', async () => {
		let view: ViewRef | undefined
		const ref = (node: ViewRef | null) => {
			view = node ?? undefined
		}
		const { rerender } = await render(
			<View ref={ref} testID='a' accessibilityLabel='label a' accessible />,
		)
		expect(view?.testID).toBe('a')
		expect(view?.accessibilityLabel).toBe('label a')
		expect(view?.accessible).toBe(true)
		await rerender(<View ref={ref} testID='b' accessibilityLabel='label b' accessible />)
		expect(view?.testID).toBe('b')
		expect(view?.accessibilityLabel).toBe('label b')
		await rerender(<View ref={ref} />)
		expect(view?.testID).toBeUndefined()
		expect(view?.accessibilityLabel).toBeUndefined()
		expect(view?.accessible).toBe(false)
	})
})
