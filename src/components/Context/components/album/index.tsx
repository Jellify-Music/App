import { ImageType } from '@jellyfin/sdk/lib/generated-client/models'
import { useTranslation } from 'react-i18next'
import goToScreenFromContextSheet from '../../utils/navigation'
import { closeContextSheet } from '../../../../stores/context'
import { getItemName } from '../../../../utils/formatting/item-names'
import ContextMenuRow from '..'
import type { ViewAlbumMenuRowProps } from './types'

export default function ViewAlbumMenuRow({
	album,
	stackNavigation,
}: ViewAlbumMenuRowProps): React.JSX.Element {
	const { t } = useTranslation()

	const onPress = () => {
		if (stackNavigation) {
			closeContextSheet()
			stackNavigation.navigate('Album', { album })
		} else goToScreenFromContextSheet('Album', { album })
	}

	return (
		<ContextMenuRow
			onPress={onPress}
			imageProp={{ imageType: ImageType.Primary, item: album }}
			label={t('context.goTo', { name: getItemName(album) })}
		/>
	)
}
