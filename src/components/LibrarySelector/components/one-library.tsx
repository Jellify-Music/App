import { useTranslation } from 'react-i18next'
import JText from '../../Global/components/text'
import { sizableTextMetrics } from '../../../theme/tokens'

export default function OneLibraryMessage(): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<JText fontSize='3' color='borderColor' textAlign='center' {...sizableTextMetrics('3')}>
			{t('librarySelector.oneLibrary')}
		</JText>
	)
}
