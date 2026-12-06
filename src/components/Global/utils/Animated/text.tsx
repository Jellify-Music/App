// eslint-disable-next-line no-restricted-imports -- TextTicker doesn't compile (it mutates and reads its controller in render); the memo keeps one controller and native pan per mount
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
	GestureRecognizerState,
	PanGestureRecognizer,
	View,
	type ViewProps,
	type ViewRef,
	type ViewSpec,
} from 'nitro-ui-renderer'
import { TEXT_TICKER_CONFIG } from '../../../../configs/animating/text-ticker'
import { DecorativeTextContext } from '../../components/text'
import { AnimatedValue, applyTranslateX } from './animated-value'
import {
	TICKER_DEFAULTS,
	TickerController,
	type TickerOptions,
	type TickerState,
} from './ticker-controller'

export interface TextTickerProps extends Partial<
	Omit<TickerOptions, 'onMarqueeComplete' | 'onScrollStart'>
> {
	children?: ReactNode
	onMarqueeComplete?: () => void
	onScrollStart?: () => void
	layout?: ViewProps['layout']
	testID?: string
	/** Centres text that fits, as a ticker sized to its content does inside a centring parent. */
	centered?: boolean
}

// Natural text width without a horizontal ScrollView or no-wrap Text: #268
const UNBOUNDED_WIDTH = 100000

const DRAGGING_STATES = [GestureRecognizerState.Began, GestureRecognizerState.Changed]

export function TextTicker({ children, layout, testID, centered, ...props }: TextTickerProps) {
	const options: TickerOptions = { ...TICKER_DEFAULTS, ...props }
	const container = useRef<ViewRef | null>(null)
	const text = useRef<ViewRef | null>(null)
	const value = useMemo(() => new AnimatedValue(0), [])
	const [state, setState] = useState<TickerState>({
		animating: false,
		contentFits: true,
		shouldBounce: false,
		isScrolling: false,
	})
	const stateRef = useRef(state)
	stateRef.current = state

	const controller = useMemo(
		() =>
			new TickerController(
				value,
				{
					measure: () =>
						container.current && text.current
							? {
									containerWidth: container.current.getFrame().width,
									textWidth: text.current.getFrame().width,
								}
							: undefined,
					onState: (next) => {
						stateRef.current = next
						setState(next)
					},
				},
				options,
			),
		[value],
	)
	const previous = useRef(options)
	controller.options = options

	useEffect(() => {
		controller.mount()
		return () => controller.dispose()
	}, [controller])

	useEffect(() => {
		controller.update(previous.current)
		previous.current = options
	}, [controller, options.disabled])

	const firstChildren = useRef(children)
	useEffect(() => {
		if (firstChildren.current === children) return
		firstChildren.current = children
		controller.childrenChanged()
	}, [controller, children])

	const bound = useRef<(() => void) | undefined>(undefined)
	useEffect(
		() => () => {
			bound.current?.()
		},
		[],
	)
	const bindText = (view: ViewRef | null) => {
		text.current = view
		bound.current?.()
		bound.current = view ? value.bind(view as ViewSpec, applyTranslateX) : undefined
	}

	const pan = useMemo(() => {
		const recognizer = new PanGestureRecognizer()
		recognizer.gestureRecognizerShouldBegin = (self, view) => {
			const { x, y } = self.translation(view)
			return (
				controller.options.scroll &&
				!stateRef.current.contentFits &&
				Math.abs(x) > Math.abs(y)
			)
		}
		recognizer.onPan = (self, view) => {
			const gesture = self.state
			if (gesture === GestureRecognizerState.Began) controller.scrollBegin()
			if (DRAGGING_STATES.includes(gesture)) controller.scrollTo(self.translation(view).x)
			else if (
				gesture === GestureRecognizerState.Ended ||
				gesture === GestureRecognizerState.Cancelled
			)
				controller.scrollEnd()
		}
		return recognizer
	}, [controller])

	const scrolling = !state.contentFits && !state.isScrolling && !options.disabled
	const centerOffset =
		centered && state.contentFits
			? Math.max(0, (controller.containerWidth - controller.textWidth) / 2)
			: 0
	const bouncing =
		options.animationType === 'bounce' ||
		(options.animationType === 'auto' && state.shouldBounce && options.bounce)

	return (
		<View
			ref={container}
			layout={{ flexDirection: 'row', overflow: 'hidden', ...layout }}
			gestureRecognizers={[pan]}>
			<View layout={{ flexDirection: 'row', width: UNBOUNDED_WIDTH }}>
				<View
					ref={bindText}
					{...(testID === undefined ? {} : { testID })}
					layout={{ flexDirection: 'row', flexShrink: 0, marginLeft: centerOffset }}>
					{children}
					{scrolling && !bouncing ? (
						<DecorativeTextContext.Provider value>
							<View
								accessible={false}
								isUserInteractionEnabled={false}
								layout={{
									position: 'absolute',
									left: controller.textWidth + options.repeatSpacer,
									flexDirection: 'row',
								}}>
								{children}
							</View>
						</DecorativeTextContext.Provider>
					) : null}
				</View>
			</View>
		</View>
	)
}

/**
 * {@link TextTicker} with our {@link TEXT_TICKER_CONFIG} applied.
 * Any props passed in will override the defaults.
 */
export const Ticker = (props: TextTickerProps) => <TextTicker {...TEXT_TICKER_CONFIG} {...props} />
