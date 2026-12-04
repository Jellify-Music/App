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
