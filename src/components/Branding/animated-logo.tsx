import { useEffect, useInsertionEffect, useRef } from 'react'
import { transitions, useAnimationControls } from 'app-animations'
import { VectorPath } from 'app-vectorgraphics'
import { processColor, type ViewDefinitionMap } from 'nitro-ui-renderer'
import { useReducedMotion } from '../../hooks/use-reduced-motion'
import { useTheme } from '../../theme/ThemeProvider'
import { JELLIFY_LOGO_PATH } from './logo'
import {
	BOUNCE_MS,
	BOUNCE_STEPS,
	colorProgressAt,
	LOGO_SIZE,
	logoFill,
} from './animated-logo-motion'

type NativeVectorPath = ViewDefinitionMap['AppVectorPath']['view']

interface JellifyLogoProps {
	rotateColor?: boolean
	animated?: boolean
}

const FRAME_MS = 16

export default function AnimatedJellifyLogo({
	rotateColor = false,
	animated = true,
}: JellifyLogoProps): React.JSX.Element {
	const { primary, success, secondary } = useTheme()
	const reducedMotion = useReducedMotion()
	const bounces = animated && !reducedMotion
	const logo = useAnimationControls({ scale: bounces ? 0 : 1 })
	const view = useRef<NativeVectorPath | null>(null)
	const colors = useRef({ primary: 0, success: 0, secondary: 0 })
	useInsertionEffect(() => {
		colors.current = {
			primary: processColor(primary),
			success: processColor(success),
			secondary: processColor(secondary),
		}
	})

	const attach = (node: NativeVectorPath | null) => {
		view.current = node
		logo.ref(node)
	}

	useEffect(() => {
		if (!bounces) return
		let step = 0
		let timer: ReturnType<typeof setTimeout>
		const next = () => {
			const { scale, fraction } = BOUNCE_STEPS[step]!
			const duration = BOUNCE_MS * fraction
			logo.animateTo({ scale }, { ...transitions.ease, duration: duration / 1000 })
			step += 1
			if (step < BOUNCE_STEPS.length) timer = setTimeout(next, duration)
		}
		next()
		return () => clearTimeout(timer)
	}, [])

	useEffect(() => {
		const paint = (progress: number) => {
			const { primary, success, secondary } = colors.current
			if (view.current) view.current.fill = logoFill(progress, primary, success, secondary)
		}
		if (!rotateColor || reducedMotion) {
			paint(0)
			return
		}
		const start = Date.now()
		const interval = setInterval(() => paint(colorProgressAt(Date.now() - start)), FRAME_MS)
		return () => clearInterval(interval)
	}, [rotateColor])

	return (
		<VectorPath
			ref={attach}
			d={JELLIFY_LOGO_PATH}
			viewBox={[300, 300]}
			fill={primary}
			layout={{
				width: LOGO_SIZE,
				height: LOGO_SIZE,
				alignSelf: 'center',
			}}
		/>
	)
}
