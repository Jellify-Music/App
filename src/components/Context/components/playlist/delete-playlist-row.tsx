import { StackActions } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import navigationRef from '../../../../screens/navigation'
import { closeContextSheet } from '../../../../stores/context'
import ContextMenuRow from '..'
import type { ContextMenuRowImageProp } from '../types'
import type { DeletePlaylistRowProps } from './types'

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
