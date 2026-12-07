import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const res = path.resolve(import.meta.dir, '../../../../../android/app/src/main/res')
const read = (file: string) => readFileSync(path.join(res, file), 'utf8')
const item = (xml: string, name: string) =>
	xml.match(new RegExp(`<item name="${name}">([^<]+)</item>`))?.[1]
const color = (xml: string, name: string) =>
	xml.match(new RegExp(`<color name="${name}">([^<]+)</color>`))?.[1]

describe('Android TextInput caret, handles and selection', () => {
	const theme = read('values/styles.xml')

	it('tint the caret and selection handles with the AppCompat accent upstream inherits', () => {
		expect(item(theme, 'colorControlActivated')).toBe('@color/accent_material')
		expect(color(read('values/colors.xml'), 'accent_material')).toBe('#FF008577')
		expect(color(read('values-night/colors.xml'), 'accent_material')).toBe('#FF80CBC4')
	})

	it('highlight selected text with the accent at 40% like the platform default', () => {
		expect(item(theme, 'android:textColorHighlight')).toBe('@color/highlighted_text_material')
		expect(read('color/highlighted_text_material.xml')).toContain(
			'<item android:alpha="0.4" android:color="@color/accent_material" />',
		)
	})
})
