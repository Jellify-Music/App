import { useTranslation } from 'react-i18next'
import ContextMenuRow from '..'
import type { DownloadMenuRowProps } from './types'

export default function DownloadMenuRow({ items }: DownloadMenuRowProps): React.JSX.Element {
	const { t } = useTranslation()

	// TODO(#68): downloaded and in-progress states, download and remove-download mutations
	return (
		<ContextMenuRow
			imageProp={{ iconName: items.length > 1 ? 'download-multiple' : 'download' }}
			label={t('context.download')}
		/>
	)
}
