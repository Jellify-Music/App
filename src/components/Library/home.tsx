import React from 'react'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import NavRow from '../Global/components/nav-row'
import type LibraryStackParamList from '../../screens/Library/types'
import type { NativeStackNavigationProp } from '../../screens/types'
import { useHasInternetRadios } from '../../api/queries/radio'
import { View } from 'unistyles'
import { themed } from '../../theme/styles'

/**
 * The Library's first screen: a row for each section of the library, each opening that
 * section full screen. Radios only shows when the server has internet radio stations.
 */
export default function LibraryHome(): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	const hasInternetRadios = useHasInternetRadios()

	return (
		<View style={themed.screen} testID='library-screen-root'>
			<ScrollView
				layout={{ flex: 1 }}
				contentInsetAdjustmentBehavior='never'
				showsVerticalScrollIndicator={false}>
				<ScrollViewContent layout={{ paddingTop: 7, paddingBottom: 160 }}>
					<NavRow
						testID='library-nav-artists'
						title={t('library.tabs.artists')}
						icon='account-music'
						iconColor='primary'
						onPress={() => navigation.navigate('Artists')}
					/>
					<NavRow
						testID='library-nav-albums'
						title={t('library.tabs.albums')}
						icon='album'
						iconColor='success'
						onPress={() => navigation.navigate('Albums')}
					/>
					<NavRow
						testID='library-nav-tracks'
						title={t('library.tabs.tracks')}
						icon='music-note'
						iconColor='warning'
						onPress={() => navigation.navigate('LibraryTracks')}
					/>
					<NavRow
						testID='library-nav-playlists'
						title={t('library.tabs.playlists')}
						icon='playlist-music'
						iconColor='primary'
						onPress={() => navigation.navigate('Playlists')}
					/>
					<NavRow
						testID='library-nav-genres'
						title={t('library.tabs.genres')}
						icon='shape'
						iconColor='success'
						onPress={() => navigation.navigate('Genres')}
					/>
					{hasInternetRadios && (
						<NavRow
							testID='library-nav-radios'
							title={t('library.tabs.radios')}
							icon='antenna'
							iconColor='warning'
							onPress={() => navigation.navigate('Radios')}
						/>
					)}
				</ScrollViewContent>
			</ScrollView>
		</View>
	)
}
