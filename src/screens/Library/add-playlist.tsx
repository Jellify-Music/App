import React, { useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { isEmpty } from 'lodash'
import { useTranslation } from 'react-i18next'
import Input from '../../components/Global/utils/Input'
import Button from '../../components/Global/utils/button'
import Icon from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import Spinner from '../../components/Global/components/spinner'
import { useAddPlaylist } from '../../api/mutations/playlist'
import { bodyLineHeights, sizableTextMetrics, spaceTokens } from '../../theme/tokens'
import type LibraryStackParamList from './types'
import type { NativeStackNavigationProp } from '../types'

export default function AddPlaylist(): React.JSX.Element {
	const { t } = useTranslation()

	const libraryStackNavigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	const [name, setName] = useState<string>('')

	const addPlaylist = useAddPlaylist()

	return (
		<View layout={{ margin: spaceTokens['4'], gap: spaceTokens['4'] }}>
			<View layout={{ gap: spaceTokens['2'] }}>
				<JText
					fontSize='2'
					fontWeight='6'
					{...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
					{t('playlist.name')}
				</JText>
				<Input onChangeText={setName} />
			</View>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-evenly',
					gap: spaceTokens['2'],
				}}>
				<Button
					danger
					borderColor='borderColor'
					onPress={() => libraryStackNavigation.goBack()}
					layout={{ flex: 1 }}
					borderWidth='1'
					icon={<Icon name='chevron-left' size='6' color='borderColor' />}>
					<JText
						fontSize='2'
						{...sizableTextMetrics('2')}
						fontWeight='6'
						color='borderColor'>
						{t('common.cancel')}
					</JText>
				</Button>
				<Button
					onPress={() => addPlaylist.mutate({ name })}
					layout={{ flex: 1 }}
					borderWidth='1'
					borderColor='primary'
					icon={
						!addPlaylist.isPending ? (
							<Icon name='content-save' size='6' color='primary' />
						) : undefined
					}
					disabled={isEmpty(name) || addPlaylist.isPending}>
					{addPlaylist.isPending ? (
						<Spinner color='primary' />
					) : (
						<JText
							fontSize='2'
							{...sizableTextMetrics('2')}
							fontWeight='6'
							color='primary'>
							{t('common.save')}
						</JText>
					)}
				</Button>
			</View>
		</View>
	)
}
