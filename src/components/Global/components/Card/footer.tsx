import { View } from 'nitro-ui-renderer'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client'
import { useAppSettingsStore } from '../../../../stores/settings/app'
import { backgroundColorClass } from '../../../../theme/classes'
import { sizeTokens } from '../../../../theme/tokens'
import { supportedShadow } from '../../../../utils/shadows'
import Icon from '../icon'
import type { CardSizeToken } from './types'

const footerTypesNeedingIndicating: BaseItemKind[] = [
	BaseItemKind.MusicAlbum,
	BaseItemKind.Playlist,
]

interface ItemCardComponentFooterProps {
	type: BaseItemKind
	size: CardSizeToken
}

const shadow = [
	{
		offsetY: 3,
		offsetX: 0,
		blurRadius: 6,
		spreadDistance: 1,
		color: 'black',
	},
] as const

export default function ItemCardFooter({ size, type }: ItemCardComponentFooterProps) {
	const { hideItemIndicators } = useAppSettingsStore()

	const displayFooter = footerTypesNeedingIndicating.includes(type) && !hideItemIndicators

	const iconName: 'cassette' | 'disc' = type === BaseItemKind.Playlist ? 'cassette' : 'disc'

	const cornerSize = sizeTokens[size] * 0.45
	const squareSize = cornerSize * Math.SQRT2
	const iconSize = cornerSize / 2.5
	const iconInset = cornerSize / 10

	if (!displayFooter) return null

	return (
		<View
			testID='card-footer'
			isUserInteractionEnabled={false}
			layout={{
				position: 'absolute',
				bottom: 0,
				right: 0,
				width: cornerSize,
				height: cornerSize,
			}}>
			<View
				testID='card-footer-background'
				className={backgroundColorClass.primary}
				layout={{
					position: 'absolute',
					bottom: -squareSize / 2,
					right: -squareSize / 2,
					width: squareSize,
					height: squareSize,
				}}
				style={{ rotate: 45, boxShadow: supportedShadow(shadow) }}
			/>
			<Icon
				testID={`card-footer-${iconName}`}
				size={iconSize}
				color='background'
				name={iconName}
				layout={{
					position: 'absolute',
					bottom: iconInset,
					right: iconInset,
					width: iconSize,
					height: iconSize,
				}}
			/>
		</View>
	)
}
