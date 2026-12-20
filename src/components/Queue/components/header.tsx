import React from 'react'
import { useTranslation } from 'react-i18next'
import { usePlayerContext } from '../../../providers/Player'
import { ITEM_ROW_HEIGHT, PLAYER_HORIZONTAL_INSET } from '../../../configs/styling/dimensions'
import Icon, { ICON_HIT_SLOP } from '../../Global/components/icon'
import { getFontSize } from '../../../theme/helpers'
import JText from '../../Global/components/text'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

const ICON_WIDTH = 24

const CHEVRON_BOX = getFontSize('7') + ICON_HIT_SLOP * 2

export default function QueueListHeader(): React.JSX.Element {
	const { t } = useTranslation()

	const { scrollViewRef } = usePlayerContext()

	const onPressUpIcon = () => scrollViewRef.current?.scrollTo({ y: 0 })

	return (
		<View
			style={themed.background('background')}
			layout={{
				flexDirection: 'row',
				justifyContent: 'center',
				paddingBottom: 2,
				height: ITEM_ROW_HEIGHT,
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
					paddingTop: 7,
				}}>
				<View
					layout={{
						width: 36,
						height: 4,
						alignSelf: 'center',
					}}
					style={[themed.background('borderColor'), { opacity: 0.5, cornerRadius: 22 }]}
				/>

				<JText fontSize='3' fontWeight='6' textAlign='center'>
					{t('queue.nowPlaying')}
				</JText>
			</View>

			<View layout={{ width: ICON_WIDTH }} />

			<View
				style={themed.background('borderColor')}
				layout={{
					position: 'absolute',
					// Bleed past the queue page's horizontal inset so the divider spans the screen
					left: -PLAYER_HORIZONTAL_INSET,
					right: -PLAYER_HORIZONTAL_INSET,
					bottom: 0,
					height: 2,
				}}
			/>
		</View>
	)
}
