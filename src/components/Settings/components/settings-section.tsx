import React, { useState } from 'react'
import Icon, { type MaterialDesignIconsIconName } from '../../Global/components/icon'
import JText from '../../Global/components/text'
import Separator, { separatorOverflow } from '../../Global/components/separator'
import type { ThemeKey } from '../../../theme/resolve'
import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics } from '../../../theme/tokens'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

interface SettingsSectionProps {
	title: string
	icon: MaterialDesignIconsIconName
	iconColor?: ThemeKey
	children: React.ReactNode
	defaultExpanded?: boolean
	collapsible?: boolean
}

const HIT_SLOP = 8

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
			layout={{ margin: 7, borderWidth: 2 }}
			style={[
				themed.background('background'),
				themed.border('borderColor'),
				{ cornerRadius: 9 },
			]}>
			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					margin: -HIT_SLOP,
					paddingHorizontal: 13 + HIT_SLOP,
					paddingVertical: 13 + HIT_SLOP,
				}}
				gestureRecognizers={press}>
				<View
					layout={{
						flex: 1,
						flexDirection: 'row',
						alignItems: 'center',
						gap: 13,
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
					<Separator borderColor='borderColor' />
					<View
						layout={separatorOverflow({
							padding: 13,
							gap: 13,
						})}>
						{children}
					</View>
				</>
			)}
		</View>
	)
}
