import React, { useState } from 'react'
import { View } from 'nitro-ui-renderer'
import Icon, { type MaterialDesignIconsIconName } from '../../Global/components/icon'
import JText from '../../Global/components/text'
import type { ThemeKey } from '../../../theme/resolve'
import { usePressable } from '../../../theme/pressable'
import { radiusTokens, sizableTextMetrics, spaceTokens } from '../../../theme/tokens'

interface SettingsSectionProps {
	title: string
	icon: MaterialDesignIconsIconName
	iconColor?: ThemeKey
	children: React.ReactNode
	defaultExpanded?: boolean
	collapsible?: boolean
}

const HIT_SLOP = 8
const SEPARATOR_HEIGHT = 1

export default function SettingsSection({
	title,
	icon,
	iconColor = 'borderColor',
	children,
	defaultExpanded = false,
	collapsible = true,
}: SettingsSectionProps): React.JSX.Element {
	const [expanded, setExpanded] = useState(defaultExpanded)

	const toggleExpanded = () => {
		if (collapsible) {
			setExpanded(!expanded)
		}
	}

	const press = usePressable({
		onPress: collapsible ? toggleExpanded : undefined,
		opacity: collapsible ? 0.7 : undefined,
	})

	const showContent = !collapsible || expanded

	return (
		<View
			className='bg-background border-borderColor'
			layout={{ margin: spaceTokens['2'], borderWidth: spaceTokens['1'] }}
			style={{ cornerRadius: radiusTokens['4'] }}>
			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					margin: -HIT_SLOP,
					paddingHorizontal: spaceTokens['3'] + HIT_SLOP,
					paddingVertical: spaceTokens['3'] + HIT_SLOP,
				}}
				gestureRecognizers={press}>
				<View
					layout={{
						flex: 1,
						flexDirection: 'row',
						alignItems: 'center',
						gap: spaceTokens['3'],
					}}>
					<Icon name={icon} color={iconColor} />
					<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
						{title}
					</JText>
				</View>
				{collapsible && (
					<Icon
						name={expanded ? 'chevron-up' : 'chevron-down'}
						color='borderColor'
						size='7'
					/>
				)}
			</View>
			{showContent && (
				<>
					<View
						className='bg-borderColor'
						layout={{ height: SEPARATOR_HEIGHT }}
						style={{ translateY: -0.5 }}
					/>
					{/* Yoga sizes upstream's Card without the Separator (maxHeight 0), so the content overflows it */}
					<View
						layout={{
							padding: spaceTokens['3'],
							gap: spaceTokens['3'],
							marginBottom: -SEPARATOR_HEIGHT,
						}}>
						{children}
					</View>
				</>
			)}
		</View>
	)
}
