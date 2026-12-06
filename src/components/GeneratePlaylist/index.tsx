import React, { useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { isEmpty } from 'lodash'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import Input from '../Global/utils/Input'
import Button from '../Global/utils/button'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import Spinner from '../Global/components/spinner'
import type { NativeStackNavigationProp } from '../../screens/types'
import type LibraryStackParamList from '../../screens/Library/types'
import { spaceTokens } from '../../theme/tokens'
import {
	useGeneratePlaylistWithAudioMuseAI,
	useSaveAudioMuseAIPlaylist,
} from '../../api/mutations/audiomuse-ai'

export default function GeneratePlaylist(): React.JSX.Element {
	const { t } = useTranslation()

	const libraryStackNavigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	const [prompt, setPrompt] = useState<string>('')
	const [name, setName] = useState<string>('')

	const generatePlaylist = useGeneratePlaylistWithAudioMuseAI()
	const savePlaylist = useSaveAudioMuseAIPlaylist()

	const tracks = generatePlaylist.data?.response.query_results ?? null
	const hasGenerated = generatePlaylist.isSuccess

	const onGenerate = () => {
		// Guards the keyboard's submit key, which ignores the button's disabled state
		if (isEmpty(prompt.trim()) || generatePlaylist.isPending) return

		generatePlaylist.mutate(prompt.trim(), {
			onSuccess: () => {
				if (isEmpty(name)) setName(prompt.trim())
			},
		})
	}

	const onSave = () =>
		tracks &&
		savePlaylist.mutate({
			name: name.trim(),
			itemIds: tracks.map((track) => track.item_id),
		})

	return (
		<View layout={{ margin: spaceTokens['4'], gap: spaceTokens['4'] }}>
			<View layout={{ gap: spaceTokens['2'] }}>
				<JText fontSize='2' fontWeight='6'>
					{t('generatePlaylist.prompt')}
				</JText>
				<Input
					placeholder={t('generatePlaylist.promptPlaceholder')}
					value={prompt}
					onChangeText={setPrompt}
					returnKeyType='go'
					onSubmitEditing={onGenerate}
				/>
			</View>

			{hasGenerated &&
				(tracks && tracks.length > 0 ? (
					<View layout={{ gap: spaceTokens['2'] }}>
						<JText fontSize='2' fontWeight='6' color='borderColor'>
							{t('generatePlaylist.tracksGenerated', { count: tracks.length })}
						</JText>

						<JText fontSize='2' fontWeight='6'>
							{t('playlist.name')}
						</JText>
						<Input value={name} onChangeText={setName} />
					</View>
				) : (
					<JText fontSize='2' color='borderColor'>
						{t('generatePlaylist.noTracks')}
					</JText>
				))}

			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-evenly',
					gap: spaceTokens['2'],
				}}>
				<Button
					danger
					borderColor='borderColor'
					borderWidth='1'
					onPress={libraryStackNavigation.goBack}
					layout={{ flex: 1 }}
					icon={<Icon name='chevron-left' size='6' color='borderColor' />}>
					<JText fontSize='2' fontWeight='6' color='borderColor'>
						{t('common.cancel')}
					</JText>
				</Button>

				<Button
					onPress={onGenerate}
					layout={{ flex: 1 }}
					borderColor='primary'
					borderWidth='1'
					icon={
						!generatePlaylist.isPending ? (
							<Icon
								name={hasGenerated ? 'refresh' : 'creation'}
								size='6'
								color='primary'
							/>
						) : undefined
					}
					disabled={isEmpty(prompt.trim()) || generatePlaylist.isPending}>
					{generatePlaylist.isPending ? (
						<Spinner color='primary' />
					) : (
						<JText fontSize='2' fontWeight='6' color='primary'>
							{hasGenerated ? t('common.retry') : t('generatePlaylist.generate')}
						</JText>
					)}
				</Button>

				{tracks && tracks.length > 0 && (
					<Button
						onPress={onSave}
						layout={{ flex: 1 }}
						borderColor='primary'
						borderWidth='1'
						icon={
							!savePlaylist.isPending ? (
								<Icon name='content-save' size='6' color='primary' />
							) : undefined
						}
						disabled={
							isEmpty(name.trim()) ||
							savePlaylist.isPending ||
							generatePlaylist.isPending
						}>
						{savePlaylist.isPending ? (
							<Spinner color='primary' />
						) : (
							<JText fontSize='2' fontWeight='6' color='primary'>
								{t('common.save')}
							</JText>
						)}
					</Button>
				)}
			</View>
		</View>
	)
}
