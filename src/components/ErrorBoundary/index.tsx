import React, { useMemo } from 'react'
import {
	AnimationCurve,
	GestureRecognizerState,
	LongPressGestureRecognizer,
	TapGestureRecognizer,
	Text,
	View,
} from 'nitro-ui-renderer'
import { useAppSettingsStore } from '../../stores/settings/app'
import i18n from '../../i18n'
import { captureError, LoggingContext } from '../../utils/logging'

type Props = {
	reloader: number
	onRetry: () => void
	onError?: (error: Error, info: React.ErrorInfo) => void
	children: React.ReactNode
}

type State = {
	hasError: boolean
	error: Error | null
}

function RetryButton({ onPress }: { onPress: () => void }) {
	const gestures = useMemo(() => {
		const tap = new TapGestureRecognizer()
		tap.onTap = () => onPress()
		const press = new LongPressGestureRecognizer()
		press.minimumPressDuration = 0
		press.onLongPress = ({ state }, view) => {
			let opacity: number
			if (state === GestureRecognizerState.Began) {
				opacity = 0.2
			} else if (
				state === GestureRecognizerState.Ended ||
				state === GestureRecognizerState.Cancelled
			) {
				opacity = 1
			} else {
				return
			}
			view.animate(0.15, AnimationCurve.Linear, () => {
				view.opacity = opacity
			}).startAnimation()
		}
		return [tap, press]
	}, [onPress])

	return (
		<View
			layout={{ marginTop: 8, paddingVertical: 12, paddingHorizontal: 32 }}
			style={{ background: 0x2563ebff, cornerRadius: 25 }}
			gestureRecognizers={gestures}>
			<Text color={0xffffffff} fontSize={17} fontWeight='semibold'>
				{i18n.t('common.retry')}
			</Text>
		</View>
	)
}

export default class ErrorBoundary extends React.Component<Props, State> {
	constructor(props: Props) {
		super(props)
		this.state = { hasError: false, error: null }
	}

	static getDerivedStateFromError(error: Error): State {
		return { hasError: true, error }
	}

	componentDidCatch(error: Error, info: React.ErrorInfo) {
		if (__DEV__) return

		const metricsEnabled = useAppSettingsStore.getState().sendMetrics

		if (metricsEnabled) {
			captureError(error, LoggingContext.UI, info.componentStack ?? undefined)
		}

		this.setState({ hasError: true, error })
	}

	componentDidUpdate(prevProps: Props) {
		if (this.props.reloader !== prevProps.reloader) {
			this.setState({ hasError: false, error: null })
		}
	}

	handleRetry = () => {
		if (this.props.onRetry) this.props.onRetry()
	}

	render() {
		if (this.state.hasError) {
			return (
				<View
					layout={{
						flex: 1,
						alignItems: 'center',
						justifyContent: 'center',
						padding: 32,
					}}
					style={{ background: 0x18181bff }}>
					<Text fontSize={60} layout={{ marginBottom: 16 }}>
						🎵😵‍💫
					</Text>
					<Text
						color={0xffffffff}
						fontSize={24}
						fontWeight='bold'
						textAlign='center'
						layout={{ marginBottom: 12 }}>
						{i18n.t('errorBoundary.title')}
					</Text>
					<Text
						color={0xa1a1aaff}
						fontSize={16}
						lineHeight={22}
						textAlign='center'
						layout={{ marginBottom: 32 }}>
						{i18n.t('errorBoundary.message')}
					</Text>
					<RetryButton onPress={this.handleRetry} />
				</View>
			)
		}
		return this.props.children
	}
}
