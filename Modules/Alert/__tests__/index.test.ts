import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { Platform } from 'nitro-ui-core'

type Shown = { text: string; style: string }[]

let shown: Shown = []
let onAction: (index: number) => void = () => {}

mock.module('../src/AlertDialog.nitro', () => ({
	AlertDialog: class {
		show(
			_title: string,
			_message: string,
			buttons: Shown,
			_cancelable: boolean,
			action: (index: number) => void,
		) {
			shown = buttons
			onAction = action
		}
	},
}))

const { Alert } = await import('../src')

beforeEach(() => {
	shown = []
})

describe('Alert on Android', () => {
	beforeEach(() => {
		Platform.OS = 'android'
	})

	it('shows an OK button when no buttons are given', () => {
		Alert.alert('Update not available')
		expect(shown).toEqual([{ text: 'OK', style: 'default' }])
	})

	it('shows no buttons for an empty button list', () => {
		Alert.alert('Title', 'Message', [])
		expect(shown).toEqual([])
	})
})

describe('Alert on iOS', () => {
	beforeEach(() => {
		Platform.OS = 'ios'
	})

	it('shows a cancel styled OK button when no buttons are given', () => {
		Alert.alert('Update not available')
		expect(shown).toEqual([{ text: 'OK', style: 'cancel' }])
	})

	it('shows a cancel styled OK button for an empty button list', () => {
		Alert.alert('Title', 'Message', [])
		expect(shown).toEqual([{ text: 'OK', style: 'cancel' }])
	})

	it('fires the first callback from the OK button that replaces a text-less button', () => {
		let pressed = 0
		Alert.alert('Title', 'Message', [{ onPress: () => (pressed += 1) }])
		expect(shown).toEqual([{ text: 'OK', style: 'cancel' }])
		onAction(0)
		expect(pressed).toBe(1)
	})

	it('drops a text-less last button but keeps earlier ones', () => {
		Alert.alert('Title', 'Message', [{}, { text: 'Yes' }, {}])
		expect(shown).toEqual([
			{ text: '', style: 'default' },
			{ text: 'Yes', style: 'default' },
		])
	})

	it('styles only the last cancel and destructive buttons', () => {
		Alert.alert('Title', 'Message', [
			{ text: 'A', style: 'cancel' },
			{ text: 'B', style: 'destructive' },
			{ text: 'C', style: 'cancel' },
			{ text: 'D', style: 'destructive' },
		])
		expect(shown).toEqual([
			{ text: 'A', style: 'default' },
			{ text: 'B', style: 'default' },
			{ text: 'C', style: 'cancel' },
			{ text: 'D', style: 'destructive' },
		])
	})
})
