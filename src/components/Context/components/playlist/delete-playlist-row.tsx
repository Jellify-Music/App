import navigationRef from '../../../../screens/navigation'
import { StackActions } from '@react-navigation/native'
import { closeContextSheet } from '../../../../stores/context'
import { DeletePlaylistRowProps } from './types'
import type { ContextMenuRowImageProp } from '../types'
import ContextMenuRow from '..'
import { useTranslation } from 'react-i18next'

const IMAGE_PROP: ContextMenuRowImageProp = {
	iconName: 'delete',
	color: 'warning',
}

export default function DeletePlaylistRow({ playlist }: DeletePlaylistRowProps): React.JSX.Element {
	const { t } = useTranslation()

	const onPress = () => {
		closeContextSheet()
		navigationRef.dispatch(
			StackActions.push('DeletePlaylist', {
				playlist,
				onDelete: closeContextSheet,
			}),
		)
	}

	return (
		<ContextMenuRow
			onPress={onPress}
			imageProp={IMAGE_PROP}
			label={t('context.deletePlaylist')}
		/>
	)
}
