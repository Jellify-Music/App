import type { ReactNode } from 'react'
import { useNavigation } from '@react-navigation/core'
import { TrackPlayer } from 'nitro-ui-player'
import { useSafeAreaInsets, View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { useIsAudioMuseEnabled } from '../../api/queries/plugins'
import { ICON_PRESS_STYLES } from '../../configs/styling/elements'
import { handleLibraryShuffle } from '../../player/controls/shuffle'
import type LibraryStackParamList from '../../screens/Library/types'
import { MaterialTopTabBar, type MaterialTopTabBarProps } from '../../screens/material-top-tabs'
import type { NativeStackNavigationProp } from '../../screens/types'
import useLibraryStore from '../../stores/library'
import { spaceTokens } from '../../theme'
import { usePressable } from '../../theme/pressable'
import type { ThemeKey } from '../../theme/resolve'
import { colorTokens } from '../../theme/tokens'
import { handleError } from '../../utils/errors'
import { applyHapticFeedback } from '../../utils/haptics'
import { LoggingContext } from '../../utils/logging'
import { supportedShadow } from '../../utils/shadows'
import Icon, { type MaterialDesignIconsIconName } from '../Global/components/icon'
import JText from '../Global/components/text'

type LibraryTabName = 'Tracks' | 'Albums' | 'Artists'

export default function LibraryTabBar(props: MaterialTopTabBarProps) {
	const { t } = useTranslation()

	const libraryStackNavigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	const insets = useSafeAreaInsets()

	const audioMuseEnabled = useIsAudioMuseEnabled()

	const tabBarShadowStyle = {
		boxShadow: supportedShadow([
			{
				offsetY: 3,
				offsetX: 0,
				blurRadius: 6,
				spreadDistance: 1,
				color: colorTokens.darkBackground75,
			},
		]),
	}

	const currentTab = props.state.routes[props.state.index]!.name as LibraryTabName | 'Playlists'

	const currentFilters = useLibraryStore((state) => {
		if (currentTab === 'Playlists') return null
		return state.filters[currentTab.toLowerCase() as 'tracks' | 'albums' | 'artists']
	})

	const hasActiveFilters =
		currentFilters &&
		(currentFilters.isFavorites === true ||
			currentFilters.isDownloaded === true ||
			currentFilters.isUnplayed === true ||
			(currentFilters.genreIds && currentFilters.genreIds.length > 0) ||
			currentFilters.yearMin != null ||
			currentFilters.yearMax != null)

	const handleShufflePress = async () => {
		applyHapticFeedback('info')

		try {
			await handleLibraryShuffle()

			await TrackPlayer.play()
		} catch (error) {
			handleError(error, LoggingContext.Queue, 'shuffleLibrary')
		}
	}

	return (
		<View layout={{ marginTop: insets.top }} style={tabBarShadowStyle}>
			<MaterialTopTabBar {...props} />

			{[''].includes(props.state.routes[props.state.index]!.name) ? null : (
				<View
					layout={{
						flexDirection: 'row',
						justifyContent: 'flex-start',
						paddingHorizontal: spaceTokens['1'],
						paddingVertical: spaceTokens['2'],
						gap: spaceTokens['2'],
					}}>
					{currentTab === 'Playlists' && (
						<>
							<ActionButton
								icon='playlist-plus'
								label={t('library.add')}
								onPress={() => {
									applyHapticFeedback('info')
									libraryStackNavigation.navigate('AddPlaylist')
								}}
							/>

							{audioMuseEnabled && (
								<ActionButton
									icon='creation'
									label={t('library.generate')}
									onPress={() => {
										applyHapticFeedback('info')
										libraryStackNavigation.navigate('GeneratePlaylist')
									}}
								/>
							)}
						</>
					)}

					{currentTab === 'Tracks' && (
						<ActionButton
							icon='shuffle'
							label={t('common.all')}
							onPress={handleShufflePress}
						/>
					)}

					{currentTab !== 'Playlists' && (
						<>
							<ActionButton
								icon='sort'
								label={t('library.sort')}
								onPress={() => {
									applyHapticFeedback('info')
									libraryStackNavigation.navigate('SortOptions', {
										currentTab,
									})
								}}
							/>

							<ActionButton
								icon={hasActiveFilters ? 'filter-variant' : 'filter'}
								label={t('library.filter')}
								color={hasActiveFilters ? 'primary' : 'borderColor'}
								onPress={() => {
									applyHapticFeedback('info')
									libraryStackNavigation.navigate('Filters', {
										currentTab,
									})
								}}
							/>
						</>
					)}

					{currentTab !== 'Playlists' && hasActiveFilters && (
						<ActionButton
							icon='filter-remove'
							label={t('common.clear')}
							onPress={() => {
								applyHapticFeedback('info')
								if (currentTab === 'Tracks') {
									useLibraryStore.getState().setTracksFilters({
										isFavorites: undefined,
										isDownloaded: false,
										isUnplayed: false,
										genreIds: undefined,
										yearMin: undefined,
										yearMax: undefined,
									})
								} else if (currentTab === 'Albums') {
									useLibraryStore.getState().setAlbumsFilters({
										isFavorites: undefined,
										yearMin: undefined,
										yearMax: undefined,
									})
								} else if (currentTab === 'Artists') {
									useLibraryStore
										.getState()
										.setArtistsFilters({ isFavorites: undefined })
								}
							}}
						/>
					)}
				</View>
			)}
		</View>
	)
}

function ActionButton({
	icon,
	label,
	color = 'borderColor',
	onPress,
}: {
	icon: MaterialDesignIconsIconName
	label: string
	color?: ThemeKey
	onPress: () => void
}): ReactNode {
	const pressable = usePressable({ onPress, opacity: ICON_PRESS_STYLES.press })

	return (
		<View
			layout={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
			gestureRecognizers={pressable}>
			<Icon name={icon} color={color} />

			<JText fontSize='2' fontWeight='6' color={color}>
				{label}
			</JText>
		</View>
	)
}
