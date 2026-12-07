import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import AnimatedJellifyLogo from '../../Branding/animated-logo'
import JText from '../../Global/components/text'
import { lineBoxMetrics, spaceTokens } from '../../../theme/tokens'

export default function Heading(): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<View layout={{ flexGrow: 1, gap: spaceTokens['2'] }}>
			<AnimatedJellifyLogo rotateColor />
			<JText
				fontSize={28}
				{...lineBoxMetrics(28, 34)}
				fontWeight={800}
				textAlign='center'
				testID='server_address_title'>
				{t('login.welcome')}
			</JText>

			<JText fontSize={22} {...lineBoxMetrics(22, 26)} fontWeight={600} textAlign='center'>
				{t('login.welcomeSubtitle')}
			</JText>
		</View>
	)
}
