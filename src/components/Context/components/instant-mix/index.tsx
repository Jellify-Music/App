import { useTranslation } from 'react-i18next'
import goToScreenFromContextSheet from '../../utils/navigation'
import ContextMenuRow from '..'
import type { ContextMenuRowImageProp } from '../types'
import type { ViewInstantMixMenuRowProps } from './types'

const IMAGE_PROP: ContextMenuRowImageProp = {
	iconName: 'access-point',
	color: 'success',
}

export default function ViewInstantMixMenuRow({
	item,
}: ViewInstantMixMenuRowProps): React.JSX.Element {
	const { t } = useTranslation()

	const onPress = () => {
		goToScreenFromContextSheet('InstantMix', { item })
	}

	return <ContextMenuRow onPress={onPress} imageProp={IMAGE_PROP} label={t('context.goToMix')} />
}
