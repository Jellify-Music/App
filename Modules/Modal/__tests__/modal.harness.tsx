import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import { Modal } from '../src'
import type { ModalAnimationType } from '../src'

type Probed = { getFrame: () => { width: number; height: number } }

function Probe({
	visible,
	animationType,
	transparent = true,
	onView,
}: {
	visible: boolean
	animationType: ModalAnimationType
	transparent?: boolean
	onView: (view: Probed) => void
}) {
	return (
		<Modal visible={visible} transparent={transparent} animationType={animationType}>
			<View
				ref={(view) => {
					if (view) onView(view)
				}}
				layout={{ flex: 1 }}
			/>
		</Modal>
	)
}

describe('Modal', () => {
	for (const animationType of ['fade', 'none'] as const) {
		it(`lays its content out at window size with animationType ${animationType}`, async () => {
			let probed: Probed | undefined
			await render(
				<Probe
					visible
					animationType={animationType}
					onView={(view) => {
						probed = view
					}}
				/>,
			)
			await waitFor(() => {
				const frame = probed?.getFrame()
				expect(frame?.width ?? 0).toBeGreaterThan(0)
				expect(frame?.height ?? 0).toBeGreaterThan(frame?.width ?? 0)
			})
		})
	}

	it('hides and shows again through visible', async () => {
		const view = await render(<Probe visible animationType='fade' onView={() => undefined} />)
		await view.rerender(<Probe visible={false} animationType='fade' onView={() => undefined} />)
		await view.rerender(<Probe visible animationType='fade' onView={() => undefined} />)
		await view.rerender(<Probe visible={false} animationType='none' onView={() => undefined} />)
	})

	it('renders no children while hidden and again once visible', async () => {
		let mounted = 0
		function Child() {
			mounted += 1
			return <View layout={{ flex: 1 }} />
		}
		const hidden = (
			<Modal visible={false} animationType='none'>
				<Child />
			</Modal>
		)
		const shown = (
			<Modal visible animationType='none'>
				<Child />
			</Modal>
		)
		const view = await render(hidden)
		expect(mounted).toBe(0)
		await view.rerender(shown)
		await waitFor(() => expect(mounted).toBeGreaterThan(0))
	})

	it('shows an opaque modal', async () => {
		await render(
			<Probe visible animationType='none' transparent={false} onView={() => undefined} />,
		)
	})
})
