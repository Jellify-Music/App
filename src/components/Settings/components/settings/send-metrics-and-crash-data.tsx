import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import { SwitchWithLabel } from '../../../Global/utils/switch-with-label'
import { useSendMetricsSetting } from '../../../../stores/settings/app'
import type { NativeStackNavigationProp, RootStackParamList } from '../../../../screens/types'
import Icon from '../../../Global/components/icon'
import JText from '../../../Global/components/text'
import { usePressable } from '../../../../theme/pressable'
import { sizableTextMetrics, spaceTokens } from '../../../../theme/tokens'
import { IS_FOSS_BUILD } from '../../../../configs/config'

export default function SendMetricsAndCrashDataSetting(): React.JSX.Element | null {
	if (IS_FOSS_BUILD) return null

	return <SendMetricsAndCrashDataToggle />
}

function SendMetricsAndCrashDataToggle(): React.JSX.Element {
	const { t } = useTranslation()

	const [sendMetrics, setSendMetrics] = useSendMetricsSetting()

	const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()

	const onDisclaimerPress = () => {
		navigation.navigate('PrivacyPolicy')
	}

	const disclaimerPress = usePressable({ onPress: onDisclaimerPress })

	return (
		<View
			layout={{
				flexShrink: 1,
				flexDirection: 'row',
				alignItems: 'center',
				justifyContent: 'space-between',
			}}>
			<View layout={{ flex: 1, gap: spaceTokens['1'] }}>
				<JText fontSize='3' {...sizableTextMetrics('3')} fontWeight='6'>
					{t('settings.analytics.title')}
				</JText>
				<View layout={{ flexDirection: 'row' }} gestureRecognizers={disclaimerPress}>
					<Icon name='information-outline' size='3' color='primary' />
					<JText fontSize='2' {...sizableTextMetrics('2')} fontWeight='4' color='primary'>
						{t('settings.analytics.learnMore')}
					</JText>
				</View>
			</View>
			<SwitchWithLabel checked={sendMetrics} onCheckedChange={setSendMetrics} size='2' />
		</View>
	)
}
