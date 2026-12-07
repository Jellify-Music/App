import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { useInstantMixContext } from '../../providers/InstantMix'
import ItemImage from '../Global/components/image'
import JText from '../Global/components/text'
import { getItemName } from '../../utils/formatting/item-names'
import { lineBoxMetrics, spaceTokens } from '../../theme/tokens'

export default function MixTrackListHeader() {
	const { t } = useTranslation()

	const { item } = useInstantMixContext()

	return (
		<View layout={{ marginTop: spaceTokens['4'], gap: spaceTokens['2'] }}>
			<View layout={{ flexDirection: 'row', justifyContent: 'center' }}>
				<ItemImage
					item={item}
					width='15'
					height='15'
					imageOptions={{
						maxHeight: 750,
						maxWidth: 750,
					}}
					elevate
					circular
				/>
			</View>

			<JText fontSize={22} {...lineBoxMetrics(22, 26)} fontWeight={600} textAlign='center'>
				{t('instantMix.title', { name: getItemName(item) })}
			</JText>
		</View>
	)
}
