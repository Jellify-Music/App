import { View } from 'unistyles'
import { useTranslation } from 'react-i18next'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import { usePressable } from '../../theme/pressable'
import { FULL_RADIUS, themed } from '../../theme/styles'
import { sizableTextMetrics } from '../../theme/tokens'

export default function ShowMoreButton({ onPress }: { onPress: () => void }) {
	const { t } = useTranslation()
	const press = usePressable({ onPress, opacity: 0.6 })

	return (
		<View layout={{ paddingHorizontal: 7, paddingVertical: 10 }}>
			<View
				gestureRecognizers={press}
				style={[themed.outlined, { cornerRadius: FULL_RADIUS }]}
				layout={{
					height: 40,
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'center',
					gap: 4,
				}}>
				<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2')}>
					{t('artist.showMore')}
				</JText>
				<Icon name='chevron-down' />
			</View>
		</View>
	)
}
