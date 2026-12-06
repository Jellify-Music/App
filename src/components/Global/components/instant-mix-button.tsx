import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { CommonActions } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import type { StackNavigation } from '../../../screens/types'
import Button from '../utils/button'
import JText from './text'
import Icon from './icon'

export function InstantMixIconButton({
	item,
	navigation,
}: {
	item: BaseItemDto
	navigation: StackNavigation
}): React.JSX.Element {
	return (
		<Icon
			name='access-point'
			color='success'
			onPress={() =>
				navigation.navigate('InstantMix', {
					item,
				})
			}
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
			borderRadius='2'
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
			borderWidth='1'>
			<JText fontSize='2' fontWeight='6' color='success'>
				{t('common.mix')}
			</JText>
		</Button>
	)
}
