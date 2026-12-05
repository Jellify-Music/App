import { useTranslation } from 'react-i18next'
import { closeContextSheet } from '../../../../stores/context'
import { openAddToPlaylistSheet } from '../../../../stores/add-to-playlist'
import ContextMenuRow from '..'
import type { ContextMenuRowImageProp } from '../types'
import type { AddToPlaylistRowProps } from './types'

const IMAGE_PROP: ContextMenuRowImageProp = {
	iconName: 'plus-circle-outline',
}

export default function AddToPlaylistRow({
	tracks,
	source,
}: AddToPlaylistRowProps): React.JSX.Element {
	const { t } = useTranslation()

	const onPress = () => {
		closeContextSheet()
		openAddToPlaylistSheet({ tracks, source })
	}

	return (
		<ContextMenuRow
			onPress={onPress}
			imageProp={IMAGE_PROP}
			label={t('context.addToPlaylist')}
		/>
	)
}
