import { createContext } from 'react'

export enum AnimationCurve {
	Linear,
	EaseIn,
	EaseOut,
	EaseInOut,
}

export enum GestureRecognizerState {
	Possible,
	Began,
	Changed,
	Ended,
	Cancelled,
	Failed,
}

class Recognizer {}

export class PanGestureRecognizer extends Recognizer {}
export class TapGestureRecognizer extends Recognizer {}
export class LongPressGestureRecognizer extends Recognizer {}

export const Application = { supportsShadows: true }
export const Keyboard = { dismiss: async () => {} }

export const View = () => null
export const Text = () => null
export const Image = () => null
export const List = () => null
export const MaskedView = () => null
export const ScrollView = () => null
export const ScrollViewContent = () => null
export const TextInput = () => null
export const ViewControllerContext = createContext(undefined)
export const viewPropsSetters = {}
export const registerView = (name: string) => name
export const registerApp = () => {}
export const renderRoot = () => {}
export const Appearance = {
	getColorScheme: () => 'light',
	addOnColorSchemeChangedListener: () => () => {},
}
export const useSafeAreaInsets = () => ({ top: 0, bottom: 0, left: 0, right: 0 })
export const useColorScheme = () => 'light'
export const useRootContext = () => ({ keyboardInset: 0 })

// The renderer's own colour parser is plain JS, so tests parse every CSS colour the app does
export { processColor } from '../../node_modules/nitro-ui-renderer/src/ColorValue'
