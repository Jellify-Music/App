import { writeFileSync } from 'node:fs'
import { COLOR_PRESETS, DISPLAY_MODES, PRESET_PALETTES } from '../src/configs/styling/themes'
import { withInteractionStates } from '../src/theme/resolve'
import {
	bodyLineHeights,
	colorTokens,
	fontSizeTokens,
	fontWeightTokens,
	radiusTokens,
	sizeTokens,
	spaceTokens,
} from '../src/theme/tokens'

const lines: string[] = []
const push = (line = '') => lines.push(line)

push("@import 'tailwindcss';")
push("@import 'uniwind';")
push()
push('@theme {')
push('\t--color-*: initial;')
push('\t--spacing-*: initial;')
push('\t--spacing: 1px;')
push('\t--radius-*: initial;')
push('\t--text-*: initial;')
push('\t--font-weight-*: initial;')
push()
for (const [name, value] of Object.entries(colorTokens)) push(`\t--color-${name}: ${value};`)
push()
for (const [name, value] of Object.entries(withInteractionStates(PRESET_PALETTES.haze.dark))) {
	if (!(name in colorTokens)) push(`\t--color-${name}: ${value};`)
}
push()
for (const [name, value] of Object.entries(spaceTokens).filter(([key]) => !key.startsWith('-')))
	push(`\t--spacing-${name}: ${value}px;`)
for (const [name, value] of Object.entries(sizeTokens))
	push(`\t--spacing-size-${name}: ${value}px;`)
push()
for (const [name, value] of Object.entries(radiusTokens)) push(`\t--radius-${name}: ${value}px;`)
push()
for (const [name, value] of Object.entries(fontSizeTokens)) {
	push(`\t--text-${name}: ${value}px;`)
	push(
		`\t--text-${name}--line-height: ${bodyLineHeights[name as keyof typeof bodyLineHeights]}px;`,
	)
}
push()
for (const [name, value] of Object.entries(fontWeightTokens))
	push(`\t--font-weight-${name}: ${value};`)
push('}')
push()
push('@layer theme {')
push('\t:root {')

const emit = (variant: string, palette: ReturnType<typeof withInteractionStates>) => {
	push(`\t\t@variant ${variant} {`)
	for (const [key, value] of Object.entries(palette)) push(`\t\t\t--color-${key}: ${value};`)
	push('\t\t}')
	push()
}

emit('light', withInteractionStates(PRESET_PALETTES.haze.light))
emit('dark', withInteractionStates(PRESET_PALETTES.haze.dark))
for (const preset of COLOR_PRESETS) {
	for (const mode of DISPLAY_MODES) {
		emit(`${preset}_${mode}`, withInteractionStates(PRESET_PALETTES[preset][mode]))
	}
}
lines.pop()
push('\t}')
push('}')

writeFileSync(new URL('../src/global.css', import.meta.url), lines.join('\n') + '\n')
