import React from 'react'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { usePlayerContext } from '../../../providers/Player'
import { useWindowSafeAreaInsets } from '../../../providers/WindowSafeArea'
import { ITEM_ROW_HEIGHT } from '../../../configs/styling/dimensions'
import { radiusTokens, sizeTokens, spaceTokens } from '../../../theme/tokens'
import Icon, { ICON_HIT_SLOP } from '../../Global/components/icon'
import { getFontSize } from '../../../theme/helpers'
import JText from '../../Global/components/text'

const ICON_WIDTH = 24

const CHEVRON_BOX = getFontSize('7') + ICON_HIT_SLOP * 2

export default function QueueListHeader(): React.JSX.Element {
	const { t } = useTranslation()

	const { top } = useWindowSafeAreaInsets()

	const { scrollViewRef } = usePlayerContext()

	const onPressUpIcon = () => scrollViewRef.current?.scrollTo({ y: 0 })

	return (
		<View
			className='bg-background'
			layout={{
				flexDirection: 'row',
				justifyContent: 'center',
				paddingHorizontal: spaceTokens['2'],
				paddingBottom: spaceTokens['1'],
				height: ITEM_ROW_HEIGHT,
				marginTop: top,
			}}>
			<View layout={{ width: ICON_WIDTH, alignSelf: 'center', alignItems: 'center' }}>
				<Icon
					size='7'
					name='chevron-up'
					layout={{ width: CHEVRON_BOX }}
					onPress={onPressUpIcon}
				/>
			</View>

			<View
				layout={{
					flex: 1,
					justifyContent: 'space-evenly',
					paddingTop: spaceTokens['2'],
				}}>
				<View
					className='bg-borderColor'
					layout={{
						width: sizeTokens['3'],
						height: sizeTokens['0-5'],
						alignSelf: 'center',
					}}
					style={{ opacity: 0.5, cornerRadius: radiusTokens['8'] }}
				/>

				<JText fontSize='3' fontWeight='6' textAlign='center'>
					{t('queue.nowPlaying')}
				</JText>
			</View>

			<View layout={{ width: ICON_WIDTH }} />

			<View
				className='bg-borderColor'
				layout={{
					position: 'absolute',
					left: 0,
					right: 0,
					bottom: 0,
					height: spaceTokens['1'],
				}}
			/>
		</View>
	)
}
