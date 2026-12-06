import type { TextProps } from 'nitro-ui-renderer'
import { convertRunTimeTicksToSeconds } from '../../../utils/mapping/ticks-to-seconds'
import { sizableTextMetrics } from '../../../theme/tokens'
import JText, { type JTextProps } from '../components/text'

export function RunTimeSeconds({
	children,
	color,
	alignment = 'center',
}: {
	children: number
	color?: JTextProps['color']
	alignment?: 'center' | 'left' | 'right'
}): React.JSX.Element {
	return (
		<JText
			fontSize='2'
			fontWeight='6'
			color={color}
			textAlign={alignment === 'left' ? 'start' : alignment === 'right' ? 'end' : 'center'}
			fontVariant={['tabular-nums']}
			{...sizableTextMetrics('2')}>
			{calculateRunTimeFromSeconds(children)}
		</JText>
	)
}

export function RunTimeTicks({
	children,
	textAlign,
	layout,
}: {
	children?: number | null | undefined
	textAlign?: JTextProps['textAlign']
	layout?: TextProps['layout']
}): React.JSX.Element | null {
	if (!children) return null

	return (
		<JText
			color='borderColor'
			fontSize='2'
			textAlign={textAlign}
			fontVariant={['tabular-nums']}
			{...sizableTextMetrics('2', layout)}>
			{calculateRunTimeFromTicks(children)}
		</JText>
	)
}

function padRunTimeNumber(number: number): string {
	if (number >= 10) return `${number}`

	return `0${number}`
}

export function calculateRunTimeFromSeconds(seconds: number): string {
	const runTimeHours = Math.floor(seconds / 3600)
	const runTimeMinutes = Math.floor((seconds % 3600) / 60)
	const runTimeSeconds = Math.floor(seconds % 60)

	return (
		(runTimeHours != 0 ? `${padRunTimeNumber(runTimeHours)}:` : '') +
		(runTimeHours != 0 ? `${padRunTimeNumber(runTimeMinutes)}:` : `${runTimeMinutes}:`) +
		padRunTimeNumber(runTimeSeconds)
	)
}

export function calculateRunTimeFromTicks(runTimeTicks: number): string {
	const runTimeTotalSeconds = convertRunTimeTicksToSeconds(runTimeTicks)

	return calculateRunTimeFromSeconds(runTimeTotalSeconds)
}
