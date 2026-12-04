import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { setThemeSettingsSource } from '../../../../theme/settings-source'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import Spinner from '../../../Global/components/spinner'

describe('Spinner', () => {
	it('is 20 points small and 36 points large', async () => {
		setThemeSettingsSource({
			useThemeSetting: () => ['dark'],
			useColorPresetSetting: () => ['haze'],
		})
		const frames: Record<string, ViewRef | null> = {}
		const track = (name: string) => (node: ViewRef | null) => {
			frames[name] = node
		}
		await render(
			<ThemeProvider>
				<View layout={{ alignSelf: 'flex-start' }} ref={track('small')}>
					<Spinner color='primary' />
				</View>
				<View layout={{ alignSelf: 'flex-start' }} ref={track('large')}>
					<Spinner size='large' color='warning' />
				</View>
			</ThemeProvider>,
		)
		await waitFor(() => expect(frames.large!.getFrame().width).toBeCloseTo(36, 0))
		expect(frames.small!.getFrame().width).toBeCloseTo(20, 0)
		expect(frames.large!.getFrame().height).toBeCloseTo(36, 0)
	})
})
