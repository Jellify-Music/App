import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import { reloadApp } from 'app-ota'
import Button from '../Global/utils/button'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { bodyLineHeights, sizableTextMetrics, spaceTokens } from '../../theme/tokens'

interface OtaProps {
	pullRequest?: boolean | undefined
}

export default function Ota({ pullRequest }: OtaProps): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation()

	const { bottom } = useWindowSafeAreaInsets()

	return (
		<View
			layout={{
				gap: spaceTokens['4'],
				marginBottom: bottom,
				marginHorizontal: spaceTokens['4'],
				marginTop: spaceTokens['6'],
			}}>
			<View layout={{ gap: spaceTokens['2'], alignItems: 'center' }}>
				<JText
					fontSize='6'
					fontWeight='6'
					textAlign='center'
					{...sizableTextMetrics('6', undefined, bodyLineHeights['6'])}>
					{t(pullRequest ? 'ota.prUpdated' : 'ota.updated')}
				</JText>
				<JText fontSize='4' textAlign='center' {...sizableTextMetrics('4')}>
					{t('ota.restartInstructions')}
				</JText>
			</View>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-evenly',
					gap: spaceTokens['2'],
				}}>
				<Button
					onPress={() => navigation.goBack()}
					layout={{ flex: 1, borderWidth: spaceTokens['1'] }}
					borderColor='borderColor'
					icon={<Icon name='chevron-left' size='7' color='borderColor' />}>
					<JText
						fontSize='4'
						fontWeight='6'
						{...sizableTextMetrics('4')}
						color='borderColor'>
						{t('common.cancel')}
					</JText>
				</Button>
				<Button
					onPress={() => reloadApp()}
					layout={{ flex: 1, borderWidth: spaceTokens['1'] }}
					borderColor='primary'
					icon={<Icon name='restart' size='7' color='primary' />}>
					<JText fontSize='4' fontWeight='6' {...sizableTextMetrics('4')} color='primary'>
						{t('ota.restart')}
					</JText>
				</Button>
			</View>
		</View>
	)
}
