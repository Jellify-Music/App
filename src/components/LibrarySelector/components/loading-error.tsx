import { useTranslation } from 'react-i18next'
import JText from '../../Global/components/text'
import { sizableTextMetrics } from '../../../theme/tokens'

export default function LoadErrorMessage(): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<JText color='warning' textAlign='center' fontSize='3' {...sizableTextMetrics('3')}>
			{t('librarySelector.loadError')}
		</JText>
	)
}
