import { useSafeAreaInsets, View } from 'nitro-ui-renderer'
import CastDialog from '../../components/CastDialog'

export default function CastDialogScreen() {
	const { top, right, bottom, left } = useSafeAreaInsets()

	return (
		<View
			layout={{
				paddingTop: top,
				paddingRight: right,
				paddingBottom: bottom,
				paddingLeft: left,
			}}>
			<CastDialog />
		</View>
	)
}
