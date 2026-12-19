import React from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { useTranslation } from 'react-i18next'
import { useArtistContext } from '../../providers/Artist'
import SectionList, {
	type SectionListRenderItemInfo,
} from '../Global/components/Lists/section-list'
import ItemRow from '../Global/components/item-row'
import JText from '../Global/components/text'
import Spinner from '../Global/components/spinner'
import ArtistHeader from './header'
import SimilarArtists from './similar'
import {
	filterForAlbums,
	filterForEPs,
	filterForSingles,
	filterForUnknown,
} from '../../configs/categorizing/albums.config'
import { useTheme } from '../../theme'
import { bodyLineHeights, sizableTextMetrics } from '../../theme/tokens'
import { View } from 'unistyles'
import { themed } from '../../theme/styles'

type ArtistSection = { title: string; data: BaseItemDto[] }

const sectionHeaderMetrics = sizableTextMetrics('3', undefined, bodyLineHeights['3'])

export default function Artist(): React.JSX.Element {
	const { t } = useTranslation()

	const { featuredOn, albums, fetchingAlbums, refresh } = useArtistContext()

	const theme = useTheme()

	const sections: ArtistSection[] = albums
		? [
				{
					title: t('artist.sections.albums'),
					data: albums.filter(filterForAlbums) ?? [],
				},
				{
					title: t('artist.sections.eps'),
					data: albums.filter(filterForEPs) ?? [],
				},
				{
					title: t('artist.sections.singles'),
					data: albums.filter(filterForSingles) ?? [],
				},
				{
					title: t('artist.sections.other'),
					data: albums.filter(filterForUnknown) ?? [],
				},
				{
					title: t('artist.sections.featuredOn'),
					data: featuredOn ?? [],
				},
			]
		: []

	const renderSectionHeader = ({ section }: { section: ArtistSection }) =>
		section.data.length > 0 ? (
			<View style={themed.background('background')} layout={{ padding: 7 }}>
				<JText
					fontSize='3'
					fontWeight='6'
					lineHeight={sectionHeaderMetrics.lineHeight}
					layout={sectionHeaderMetrics.layout}>
					{section.title}
				</JText>
			</View>
		) : null

	const renderItem = ({ item }: SectionListRenderItemInfo<BaseItemDto, ArtistSection>) => (
		<ItemRow item={item} />
	)

	const ListEmptyComponent = (
		<View layout={{ justifyContent: 'center' }}>
			{fetchingAlbums ? (
				<View layout={{ alignItems: 'center' }}>
					<Spinner color='primary' />
				</View>
			) : (
				<JText fontSize='3' color='neutral' {...sizableTextMetrics('3')}>
					{t('artist.noAlbums')}
				</JText>
			)}
		</View>
	)

	return (
		<SectionList
			sections={sections}
			ListHeaderComponent={ArtistHeader}
			renderSectionHeader={renderSectionHeader}
			renderItem={renderItem}
			refreshControl={{
				refreshing: fetchingAlbums,
				onRefresh: refresh,
				tintColor: theme.primary,
			}}
			ListFooterComponent={SimilarArtists}
			ListEmptyComponent={ListEmptyComponent}
			layout={{ flex: 1 }}
		/>
	)
}
