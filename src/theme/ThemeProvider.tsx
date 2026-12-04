import '../global.css'
import { createContext, useContext, useInsertionEffect, useMemo, type ReactNode } from 'react'
import { useColorScheme } from 'nitro-ui-renderer'
import { Uniwind } from 'uniwind'
import {
	DEFAULT_THEME_NAME,
	resolveThemeName,
	themes,
	type ThemeName,
	type ThemeValues,
} from './resolve'
import { useColorPresetSetting, useThemeSetting } from './settings-source'

interface ThemeContextValue {
	name: ThemeName
	values: ThemeValues
}

const ThemeContext = createContext<ThemeContextValue>({
	name: DEFAULT_THEME_NAME,
	values: themes[DEFAULT_THEME_NAME],
})

export function ThemeProvider({ children }: { children: ReactNode }) {
	const [theme] = useThemeSetting()
	const [colorPreset] = useColorPresetSetting()
	const systemScheme = useColorScheme()

	const name = resolveThemeName(theme, colorPreset, systemScheme)
	useInsertionEffect(() => {
		Uniwind.setTheme(name)
	}, [name])

	const value = useMemo(() => ({ name, values: themes[name] }), [name])

	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeValues {
	return useContext(ThemeContext).values
}

export function useThemeName(): ThemeName {
	return useContext(ThemeContext).name
}
