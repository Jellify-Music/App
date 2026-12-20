import { useEffect, useInsertionEffect, useRef, useState, type ReactNode } from 'react'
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
import { applyTranslateX, useAnimatedValue } from './animated-value'
import {
	TICKER_DEFAULTS,
	TickerController,
	type TickerOptions,
	type TickerState,
} from './ticker-controller'
import { guarded } from '../../../../utils/logging/globalErrorHandler'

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

interface TextTickerState extends TickerState {
	textWidth: number
}

// Natural text width without a horizontal ScrollView or no-wrap Text: #268
const UNBOUNDED_WIDTH = 100000

const DRAGGING_STATES = [GestureRecognizerState.Began, GestureRecognizerState.Changed]

export function TextTicker({ children, layout, testID, centered, ...props }: TextTickerProps) {
	const options: TickerOptions = { ...TICKER_DEFAULTS, ...props }
	const container = useRef<ViewRef | null>(null)
	const text = useRef<ViewRef | null>(null)
	const value = useAnimatedValue(0)
	const [state, setState] = useState<TextTickerState>({
		animating: false,
		contentFits: true,
		shouldBounce: false,
		isScrolling: false,
		textWidth: 0,
	})
	const controller = useRef<TickerController | null>(null)
	const previous = useRef(options)

	useInsertionEffect(() => {
		if (controller.current) controller.current.options = options
	})

	useEffect(() => {
		const ticker = new TickerController(
			value,
			{
				measure: () =>
					container.current && text.current
						? {
								containerWidth: container.current.getFrame().width,
								textWidth: text.current.getFrame().width,
							}
						: undefined,
				onState: (next) =>
					setState({
						...next,
						textWidth: ticker.textWidth,
					}),
			},
			previous.current,
		)
		controller.current = ticker
		ticker.mount()
		return () => ticker.dispose()
	}, [value])

	useEffect(() => {
		controller.current?.update(previous.current)
		previous.current = options
	}, [options.disabled])

	const firstChildren = useRef(children)
	useEffect(() => {
		if (firstChildren.current === children) return
		firstChildren.current = children
		controller.current?.childrenChanged()
	}, [children])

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

	const pan = guarded(new PanGestureRecognizer())
	pan.gestureRecognizerShouldBegin = (self, view) => {
		const ticker = controller.current
		if (!ticker) return false
		const { x, y } = self.translation(view)
		return ticker.options.scroll && !ticker.state.contentFits && Math.abs(x) > Math.abs(y)
	}
	pan.onPan = (self, view) => {
		const ticker = controller.current
		if (!ticker) return
		const gesture = self.state
		if (gesture === GestureRecognizerState.Began) ticker.scrollBegin()
		if (DRAGGING_STATES.includes(gesture)) ticker.scrollTo(self.translation(view).x)
		else if (
			gesture === GestureRecognizerState.Ended ||
			gesture === GestureRecognizerState.Cancelled
		)
			ticker.scrollEnd()
	}

	useEffect(() => () => pan.dispose(), [pan])

	const scrolling = !state.contentFits && !state.isScrolling && !options.disabled
	// Pure flex centring (outer centres the unbounded row, inner centres the text), so fitting text
	// is centred on the first frame instead of jumping once the async measurement lands.
	const justifyContent = centered && state.contentFits ? 'center' : undefined
	const bouncing =
		options.animationType === 'bounce' ||
		(options.animationType === 'auto' && state.shouldBounce && options.bounce)

	return (
		<View
			ref={container}
			layout={{ flexDirection: 'row', overflow: 'hidden', justifyContent, ...layout }}
			gestureRecognizers={[pan]}>
			<View layout={{ flexDirection: 'row', width: UNBOUNDED_WIDTH, justifyContent }}>
				<View
					ref={bindText}
					{...(testID === undefined ? {} : { testID })}
					layout={{ flexDirection: 'row', flexShrink: 0 }}>
					{children}
					{scrolling && !bouncing ? (
						<DecorativeTextContext.Provider value>
							<View
								accessible={false}
								isUserInteractionEnabled={false}
								layout={{
									position: 'absolute',
									left: state.textWidth + options.repeatSpacer,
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
