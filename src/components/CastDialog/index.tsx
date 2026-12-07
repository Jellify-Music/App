import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import { sizableParagraphMetrics } from '../../theme/tokens'

export default function CastDialog() {
	return <CastDialogNoDevices />
}

function CastDialogNoDevices() {
	const { t } = useTranslation()

	return (
		<View layout={{ justifyContent: 'center' }}>
			<Icon size='10' name='speaker-off' />
			<JText fontSize='4' fontWeight='6' {...sizableParagraphMetrics('4')}>
				{t('cast.noDevices')}
			</JText>
		</View>
	)
}
