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
export const useSafeAreaInsets = () => ({ top: 0, bottom: 0, left: 0, right: 0 })
export const useColorScheme = () => 'light'
export const useRootContext = () => ({ keyboardInset: 0 })
