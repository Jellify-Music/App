import {
	type BaseItemDto,
	BaseItemKind,
	ItemFields,
	ItemSortBy,
	SortOrder,
} from '@jellyfin/sdk/lib/generated-client/models'
import type { JellifyLibrary } from '../../../../types/JellifyLibrary'
import { Api } from '@jellyfin/sdk'
import { fetchItem } from '../../item'
import type { JellifyUser } from '../../../../types/JellifyUser'
import { ApiLimits } from '../../../../configs/querying/index.config'
import buildYearsParam from '../../../../utils/mapping/build-years-param'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api'

export function fetchAlbums(
	api: Api | undefined,
	user: JellifyUser | undefined,
	library: JellifyLibrary | undefined,
	page: number,
	isFavorite: boolean | undefined,
	sortBy: ItemSortBy[] = [ItemSortBy.SortName],
	sortOrder: SortOrder[] = [SortOrder.Ascending],
	yearMin?: number,
	yearMax?: number,
	signal?: AbortSignal,
): Promise<BaseItemDto[]> {
	return new Promise((resolve, reject) => {
		if (!api) return reject('No API instance provided')
		if (!user) return reject('No user provided')

		const yearsParam = buildYearsParam(yearMin, yearMax)

		getLibraryApi(api)
			.getItems(
				{
					parentId: library?.musicLibraryId,
					includeItemTypes: [BaseItemKind.MusicAlbum],
					userId: user.id,
					sortBy: sortBy,
					sortOrder: sortOrder,
					startIndex: page * ApiLimits.Library,
					limit: ApiLimits.Library,
					isFavorite: isFavorite,
					// The count tells whether every track is downloaded
					fields: [ItemFields.SortName, ItemFields.ChildCount],
					recursive: true,
					years: yearsParam,
					enableUserData: true,
				},
				{
					signal,
				},
			)
			.then(({ data }) => {
				const items = data.Items ?? []
				return resolve(items)
			})
			.catch((error) => {
				console.error(error)
				return reject(error)
			})
	})
}

export function fetchAlbumById(
	api: Api | undefined,
	albumId: string,
	signal?: AbortSignal,
): Promise<BaseItemDto> {
	return new Promise((resolve, reject) => {
		fetchItem(albumId, signal)
			.then((item) => {
				resolve(item)
			})
			.catch((error) => {
				reject(error)
			})
	})
}
