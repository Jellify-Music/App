import { useState } from 'react'
import { afterEach, describe, expect, it, render, spyOn, waitFor } from 'nitro-ui-harness'
import { processColor, View, type ViewRef } from 'nitro-ui-renderer'
import { UnistylesRuntime, useUnistyles, View as StyledView } from 'unistyles'
import type { Appearance } from '../../types/theme'
import { setThemeSettingsSource } from '../settings-source'
import { ThemeProvider, useTheme, useThemeName } from '../ThemeProvider'
import { themes } from '../resolve'
import { themed } from '../styles'
import Button from '../../components/Global/utils/button'
import IconButton from '../../components/Global/utils/icon-button'
import Icon from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import Spinner from '../../components/Global/components/spinner'

const defaultSource = {
	useThemeSetting: () => ['system'] as const,
	useColorPresetSetting: () => ['haze'] as const,
}

afterEach(() => {
	setThemeSettingsSource(defaultSource)
	UnistylesRuntime.setTheme('haze_dark')
})

let seen: { name?: string; primary?: string; unistyles?: string } = {}
let swatch: ViewRef | null = null

function Probe() {
	const name = useThemeName()
	const theme = useTheme()
	const { rt } = useUnistyles()
	seen = { name, primary: theme.primary, unistyles: rt.themeName }
	return (
		<StyledView
			ref={(node) => {
				swatch = node
			}}
			style={themed.background('primary')}
			layout={{ width: 1, height: 1 }}
		/>
	)
}

describe('theme provider', () => {
	it('resolves the persisted settings and drives the Unistyles theme', async () => {
		setThemeSettingsSource({
			useThemeSetting: () => ['oled'],
			useColorPresetSetting: () => ['ocean'],
		})
		await render(
			<ThemeProvider>
				<Probe />
			</ThemeProvider>,
		)
		await waitFor(() => expect(seen.unistyles).toBe('ocean_oled'))
		expect(seen.name).toBe('ocean_oled')
		expect(seen.primary).toBe(themes.ocean_oled.primary)
		await waitFor(() => expect(swatch!.backgroundColor).toBe(processColor('#4FC3F7')))
	})

	it('switches the Unistyles theme without updates from an insertion effect', async () => {
		let switchTheme: (theme: Appearance) => void = () => {}
		setThemeSettingsSource({
			useThemeSetting: () => {
				const [theme, setTheme] = useState<Appearance>('light')
				switchTheme = setTheme
				return [theme]
			},
			useColorPresetSetting: () => ['haze'],
		})
		const errors = spyOn(console, 'error')
		try {
			await render(
				<ThemeProvider>
					<Probe />
				</ThemeProvider>,
			)
			await waitFor(() => expect(seen.unistyles).toBe('haze_light'))
			switchTheme('dark')
			await waitFor(() => expect(seen.unistyles).toBe('haze_dark'))
			await waitFor(() =>
				expect(swatch!.backgroundColor).toBe(processColor(themes.haze_dark.primary)),
			)
			expect(seen.name).toBe('haze_dark')
			expect(seen.primary).toBe(themes.haze_dark.primary)
			expect(errors.mock.calls.map(([message]) => String(message))).not.toContain(
				'useInsertionEffect must not schedule updates.',
			)
		} finally {
			errors.mockRestore()
		}
	})
})

describe('primitives', () => {
	it('lays out text, icons, buttons, icon buttons and the spinner', async () => {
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
				<View layout={{ alignSelf: 'flex-start' }} ref={track('text')}>
					<JText fontWeight='6' color='primary'>
						Label
					</JText>
				</View>
				<View layout={{ alignSelf: 'flex-start' }} ref={track('icon')}>
					<Icon name='heart' color='danger' size='5' />
				</View>
				<View layout={{ alignSelf: 'flex-start' }} ref={track('button')}>
					<Button>Press</Button>
				</View>
				<View layout={{ alignSelf: 'flex-start' }} ref={track('iconButton')}>
					<IconButton name='heart' size='4' circular onPress={() => {}} />
				</View>
				<View layout={{ alignSelf: 'flex-start' }} ref={track('spinner')}>
					<Spinner />
				</View>
			</ThemeProvider>,
		)
		await waitFor(() => expect(frames.button!.getFrame().height).toBeCloseTo(38, 0))
		expect(frames.text!.getFrame().height).toBeGreaterThan(0)
		expect(frames.icon!.getFrame().width).toBeGreaterThan(15)
		expect(frames.iconButton!.getFrame().width).toBeCloseTo(44, 0)
		expect(frames.spinner!.getFrame().width).toBeCloseTo(20, 0)
	})
})
