import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { CommonActions } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import type { ViewProps } from 'nitro-ui-renderer'
import type { StackNavigation } from '../../../screens/types'
import type { FontSizeToken } from '../../../theme/tokens'
import Button from '../utils/button'
import JText from './text'
import Icon from './icon'

export function InstantMixIconButton({
	item,
	navigation,
	size,
	layout,
}: {
	item: BaseItemDto
	navigation: StackNavigation
	size?: FontSizeToken | number
	layout?: ViewProps['layout']
}): React.JSX.Element {
	return (
		<Icon
			name='access-point'
			color='success'
			size={size}
			onPress={() =>
				navigation.navigate('InstantMix', {
					item,
				})
			}
			layout={layout}
		/>
	)
}

export function InstantMixButton({
	item,
	navigation,
}: {
	item: BaseItemDto
	navigation: StackNavigation
}): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<Button
			icon={<Icon name='access-point' color='success' size='7' />}
			onPress={() =>
				navigation.dispatch(
					CommonActions.navigate('InstantMix', {
						item,
					}),
				)
			}
			layout={{ flex: 1 }}
			borderColor='success'
			borderWidth={2}>
			<JText fontSize='2' fontWeight='6' color='success'>
				{t('common.mix')}
			</JText>
		</Button>
	)
}
