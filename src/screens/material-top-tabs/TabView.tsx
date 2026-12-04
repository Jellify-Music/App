import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
	GestureRecognizerState,
	PanGestureRecognizer,
	View,
	type ViewSpec,
} from 'nitro-ui-renderer'
import {
	AnimatedValue,
	applyTranslateX,
	useAnimatedValue,
	useBoundRef,
} from '../../components/Global/utils/Animated'
import { PAGE_ANIMATION_MS, canDragFrom, clampPosition, settleIndex } from './pager-math'

export type TabViewRoute = { key: string }

export type TabViewState = { index: number; routes: TabViewRoute[] }

export type SceneRendererProps = {
	position: AnimatedValue
	jumpTo: (key: string) => void
}

export type TabViewProps = {
	navigationState: TabViewState
	onIndexChange: (index: number) => void
	renderScene: (props: SceneRendererProps & { route: TabViewRoute }) => ReactNode
	renderTabBar: (props: SceneRendererProps) => ReactNode
	renderLazyPlaceholder?: (props: { route: TabViewRoute }) => ReactNode
	lazy?: boolean | ((props: { route: TabViewRoute }) => boolean)
	lazyPreloadDistance?: number
	swipeEnabled?: boolean
	animationEnabled?: boolean
	onSwipeStart?: () => void
	onSwipeEnd?: () => void
	sceneStyle?: (route: TabViewRoute) => { backgroundColor?: string } | undefined
}

type EnterListener = (index: number) => void

function SceneView({
	children,
	navigationState,
	lazy,
	index,
	lazyPreloadDistance,
	addEnterListener,
	width,
	background,
}: {
	children: (props: { loading: boolean }) => ReactNode
	navigationState: TabViewState
	lazy: boolean
	index: number
	lazyPreloadDistance: number
	addEnterListener: (listener: EnterListener) => () => void
	width: `${number}%`
	background: string | undefined
}) {
	const [isLoading, setIsLoading] = useState(
		Math.abs(navigationState.index - index) > lazyPreloadDistance,
	)

	if (isLoading && Math.abs(navigationState.index - index) <= lazyPreloadDistance) {
		setIsLoading(false)
	}

	useEffect(() => {
		if (!isLoading) return
		if (lazy) {
			return addEnterListener((value) => {
				if (value === index) setIsLoading(false)
			})
		}
		const timer = setTimeout(() => setIsLoading(false), 0)
		return () => clearTimeout(timer)
	}, [addEnterListener, index, isLoading, lazy])

	return (
		<View
			layout={{ width, overflow: 'hidden' }}
			{...(background === undefined ? {} : { style: { background } })}>
			{children({ loading: isLoading })}
		</View>
	)
}

export function TabView({
	navigationState,
	onIndexChange,
	renderScene,
	renderTabBar,
	renderLazyPlaceholder = () => null,
	lazy = false,
	lazyPreloadDistance = 0,
	swipeEnabled = true,
	animationEnabled = true,
	onSwipeStart,
	onSwipeEnd,
	sceneStyle,
}: TabViewProps) {
	const { index, routes } = navigationState
	const count = routes.length
	const position = useAnimatedValue(index)
	const initialIndex = useRef(index).current
	const indexRef = useRef(index)
	const listeners = useRef(new Set<EnterListener>())
	const stateRef = useRef({ routes, onIndexChange, onSwipeStart, onSwipeEnd, swipeEnabled })
	stateRef.current = { routes, onIndexChange, onSwipeStart, onSwipeEnd, swipeEnabled }
	const animationRef = useRef(animationEnabled)
	animationRef.current = animationEnabled

	const move = (to: number) => {
		if (animationRef.current) position.timing(to, { duration: PAGE_ANIMATION_MS })
		else position.set(to)
	}

	const jumpTo = (key: string) => {
		const to = stateRef.current.routes.findIndex((route) => route.key === key)
		if (to < 0) return
		indexRef.current = to
		move(to)
		stateRef.current.onIndexChange(to)
	}
	const jumpToRef = useRef(jumpTo)
	jumpToRef.current = jumpTo
	const [stableJumpTo] = useState(() => (key: string) => jumpToRef.current(key))

	useEffect(() => {
		if (indexRef.current === index) return
		indexRef.current = index
		move(index)
	}, [index])

	const [addEnterListener] = useState(() => (listener: EnterListener) => {
		listeners.current.add(listener)
		return () => {
			listeners.current.delete(listener)
		}
	})

	const gesture = useMemo(() => {
		const recognizer = new PanGestureRecognizer()
		let start = 0
		let enterNotified = false
		let swipeEndTimer: ReturnType<typeof setTimeout> | undefined
		const widthOf = (view: ViewSpec) => view.getFrame().width

		recognizer.gestureRecognizerShouldBegin = (self, view) => {
			if (!stateRef.current.swipeEnabled) return false
			const { x, y } = self.translation(view)
			const horizontal = Math.abs(x) >= Math.abs(y)
			return horizontal && canDragFrom(indexRef.current, stateRef.current.routes.length, x)
		}

		recognizer.onPan = (self, view) => {
			const total = stateRef.current.routes.length
			const width = widthOf(view)
			if (width <= 0) return
			const { x } = self.translation(view)
			switch (self.state) {
				case GestureRecognizerState.Began:
					clearTimeout(swipeEndTimer)
					start = position.value
					enterNotified = false
					position.set(start)
					stateRef.current.onSwipeStart?.()
					return
				case GestureRecognizerState.Changed: {
					const next = clampPosition(start - x / width, total)
					if (!enterNotified && next !== indexRef.current) {
						enterNotified = true
						const entering =
							next > indexRef.current ? indexRef.current + 1 : indexRef.current - 1
						listeners.current.forEach((listener) => listener(entering))
					}
					position.set(next)
					return
				}
				case GestureRecognizerState.Ended:
				case GestureRecognizerState.Cancelled: {
					const velocity =
						self.state === GestureRecognizerState.Ended ? self.velocity(view).x : 0
					const target = settleIndex(
						clampPosition(start - x / width, total),
						velocity,
						indexRef.current,
						total,
					)
					position.timing(target, { duration: PAGE_ANIMATION_MS })
					if (target !== indexRef.current) {
						indexRef.current = target
						stateRef.current.onIndexChange(target)
					}
					swipeEndTimer = setTimeout(
						() => stateRef.current.onSwipeEnd?.(),
						PAGE_ANIMATION_MS,
					)
					return
				}
			}
		}
		return recognizer
	}, [position])

	useEffect(() => () => gesture.dispose(), [gesture])

	const applyStrip = useMemo(
		() => (view: ViewSpec, value: number) =>
			applyTranslateX(view, -(value - initialIndex) * (view.getFrame().width / count)),
		[initialIndex, count],
	)
	const stripRef = useBoundRef(position, applyStrip)

	const sceneProps = { position, jumpTo: stableJumpTo }
	const pageWidth = `${100 / count}%` as const

	return (
		<View layout={{ flex: 1, flexDirection: 'column-reverse', overflow: 'hidden' }}>
			<View layout={{ flex: 1, overflow: 'hidden' }} gestureRecognizers={[gesture]}>
				<View
					ref={stripRef}
					layout={{
						flexDirection: 'row',
						flexShrink: 0,
						width: `${100 * count}%`,
						height: '100%',
						left: `${-100 * initialIndex}%`,
					}}>
					{routes.map((route, i) => (
						<SceneView
							key={route.key}
							index={i}
							navigationState={navigationState}
							lazy={typeof lazy === 'function' ? lazy({ route }) : lazy}
							lazyPreloadDistance={lazyPreloadDistance}
							addEnterListener={addEnterListener}
							width={pageWidth}
							background={sceneStyle?.(route)?.backgroundColor}>
							{({ loading }) =>
								loading
									? renderLazyPlaceholder({ route })
									: renderScene({ ...sceneProps, route })
							}
						</SceneView>
					))}
				</View>
			</View>
			{renderTabBar(sceneProps)}
		</View>
	)
}
