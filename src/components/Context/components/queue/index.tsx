import { useTranslation } from 'react-i18next'
import ContextMenuRow from '..'
import { QueuingType } from '../../../../enums/queuing-type'
import { addToQueue } from '../../../../player/queuing'
import type { ContextMenuRowImageProp } from '../types'
import type { AddToQueueMenuRowsProps } from './types'

const IMAGE_PROP: ContextMenuRowImageProp = {
	iconName: 'playlist-play',
}

export default function AddToQueueMenuRows({ tracks }: AddToQueueMenuRowsProps): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<>
			<ContextMenuRow
				imageProp={IMAGE_PROP}
				label={t('context.playNext')}
				onPress={() => addToQueue({ tracks, queuingType: QueuingType.PlayNext })}
			/>

			<ContextMenuRow
				imageProp={IMAGE_PROP}
				label={t('context.playLater')}
				onPress={() => addToQueue({ tracks, queuingType: QueuingType.PlayLater })}
			/>
		</>
	)
}
