import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import Icon from '../../Global/components/icon'
import JText from '../../Global/components/text'
import { sizableTextMetrics, spaceTokens } from '../../../theme/tokens'

export default function NoLibrariesMessage(): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<View layout={{ alignItems: 'center', gap: spaceTokens['2'] }}>
			<Icon name='alert' color='warning' />
			<JText color='warning' textAlign='center' fontSize='3' {...sizableTextMetrics('3')}>
				{t('librarySelector.noLibraries')}
			</JText>
			<JText color='borderColor' textAlign='center' fontSize='2' {...sizableTextMetrics('2')}>
				{t('librarySelector.noLibrariesHint')}
			</JText>
		</View>
	)
}
