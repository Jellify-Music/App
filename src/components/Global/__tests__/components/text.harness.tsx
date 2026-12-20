import '../../../../__tests__/support/app-setup'
import { describe, expect, it, render } from 'nitro-ui-harness'
import { Text, View } from 'nitro-ui-renderer'
import { getFigtreeFont } from '../../../../theme/fonts'

type Measured = { getFrame: () => { width: number } }

async function widths(tabular: boolean) {
	const views: Record<string, Measured | undefined> = {}
	const label = (digits: string) => (
		<Text
			key={digits}
			fontVariant={tabular ? ['tabular-nums'] : undefined}
			font={getFigtreeFont('6')}
			fontSize={40}
			ref={(node) => {
				views[digits] = (node as Measured | null) ?? undefined
			}}>
			{digits}
		</Text>
	)
	await render(
		<View layout={{ flexDirection: 'column', alignItems: 'flex-start' }}>
			{label('1111')}
			{label('0000')}
		</View>,
	)
	return [views['1111']!.getFrame().width, views['0000']!.getFrame().width]
}

describe('Text fontVariant', () => {
	it('renders proportional figures by default', async () => {
		const [narrow, wide] = await widths(false)
		expect(narrow).toBeLessThan(wide)
	})

	it('renders equal-width figures with fontVariant tabular-nums', async () => {
		const [narrow, wide] = await widths(true)
		expect(narrow).toBe(wide)
	})
})
