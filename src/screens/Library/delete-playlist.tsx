import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import Button from '../../components/Global/utils/button'
import Icon from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import Spinner from '../../components/Global/components/spinner'
import { useDeletePlaylist } from '../../api/mutations/playlist'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { sizableTextMetrics, spaceTokens } from '../../theme/tokens'
import type LibraryStackParamList from './types'
import type { LibraryDeletePlaylistProps } from './types'
import type { NativeStackNavigationProp } from '../types'

export default function DeletePlaylist({ route }: LibraryDeletePlaylistProps): React.JSX.Element {
	const { t } = useTranslation()

	const libraryStackNavigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	const deletePlaylist = useDeletePlaylist()

	const { bottom } = useWindowSafeAreaInsets()

	return (
		<View
			layout={{
				margin: spaceTokens['4'],
				gap: spaceTokens['4'],
				justifyContent: 'space-between',
				marginBottom: bottom,
			}}>
			<JText fontSize='4' fontWeight='6' textAlign='center' {...sizableTextMetrics('4')}>
				{t('playlist.deleteConfirm', {
					name: route.params.playlist.Name ?? t('placeholders.untitledPlaylist'),
				})}
			</JText>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-evenly',
					gap: spaceTokens['2'],
				}}>
				<Button
					onPress={() => libraryStackNavigation.goBack()}
					layout={{ flex: 1, borderWidth: spaceTokens['1'] }}
					borderColor='borderColor'
					icon={<Icon name='chevron-left' size='7' color='borderColor' />}>
					<JText
						fontSize='4'
						fontWeight='6'
						{...sizableTextMetrics('4')}
						color='borderColor'>
						{t('common.cancel')}
					</JText>
				</Button>
				<Button
					danger
					layout={{ flex: 1, borderWidth: spaceTokens['1'] }}
					borderColor='warning'
					onPress={() => deletePlaylist.mutate(route.params.playlist)}
					icon={
						!deletePlaylist.isPending ? (
							<Icon name='trash-can-outline' size='7' color='warning' />
						) : undefined
					}>
					{deletePlaylist.isPending ? (
						<Spinner color='warning' />
					) : (
						<JText
							fontSize='4'
							fontWeight='6'
							{...sizableTextMetrics('4')}
							color='warning'>
							{t('common.delete')}
						</JText>
					)}
				</Button>
			</View>
		</View>
	)
}
