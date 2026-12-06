import React from 'react'
import { View } from 'nitro-ui-renderer'
import Icon from '../../Global/components/icon'
import ItemImage from '../../Global/components/image'
import JText from '../../Global/components/text'
import CircularProgressIndicator from '../../Global/components/DownloadIndicator/circular-progress-indicator'
import { Ticker } from '../../Global/utils/Animated/text'
import { usePressable } from '../../../theme/pressable'
import { sizeTokens, spaceTokens } from '../../../theme/tokens'
import type { ContextMenuRowImageProp, ContextMenuRowProps } from './types'

export default function ContextMenuRow({
	imageProp,
	label,
	onPress,
	disabled,
	labelRef,
}: ContextMenuRowProps): React.JSX.Element {
	const pressable = usePressable({ onPress, disabled, opacity: 0.5 })

	return (
		<View
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				justifyContent: 'flex-start',
				width: '100%',
				gap: spaceTokens['2'],
				paddingHorizontal: spaceTokens['3'],
				paddingVertical: spaceTokens['2'],
			}}
			style={disabled ? { opacity: 0.5 } : undefined}
			gestureRecognizers={pressable}>
			<View
				layout={{
					width: sizeTokens['6'],
					justifyContent: 'center',
					alignItems: 'center',
				}}>
				<ContextMenuRowImage imageProp={imageProp} />
			</View>

			<View layout={{ flex: 1 }}>
				<Ticker>
					<JText
						ref={labelRef}
						fontSize='3'
						fontWeight='6'
						numberOfLines={1}
						color={disabled ? 'borderColor' : undefined}>
						{label}
					</JText>
				</Ticker>
			</View>
		</View>
	)
}

function ContextMenuRowImage({
	imageProp,
}: {
	imageProp: ContextMenuRowImageProp
}): React.JSX.Element {
	if ('imageType' in imageProp)
		return (
			<ItemImage
				circular={imageProp.circular}
				item={imageProp.item}
				type={imageProp.imageType}
				height='3'
				width='3'
				imageOptions={{ maxWidth: 100, maxHeight: 100, quality: 100 }}
				elevate
			/>
		)

	if ('progress' in imageProp)
		return <CircularProgressIndicator progress={imageProp.progress} size={24} strokeWidth={4} />

	return <Icon size='8' color={imageProp.color ?? 'primary'} name={imageProp.iconName} />
}
