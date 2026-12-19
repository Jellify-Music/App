import { Platform } from 'nitro-ui-core'
import { AudioRoutePicker } from 'nitro-ui-player'
import Icon from '../../components/Global/components/icon'

function onHeaderRightPress() {
	AudioRoutePicker?.showRoutePicker()
}

export default function CastDialogHeaderRight() {
	return Platform.OS === 'ios' ? (
		<Icon name='cast-audio-variant' onPress={onHeaderRightPress} />
	) : null
}
