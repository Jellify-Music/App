import { create } from 'zustand'
import { createJSONStorage, devtools, persist } from 'zustand/middleware'
import { mmkvStateStorage } from '../../constants/storage'
import {
	DEFAULT_ARTIST_PAGE_SETTINGS,
	type ArtistPageSettings,
	type HideableSection,
} from '../../configs/artist-page'

type ArtistPageSettingsStore = ArtistPageSettings & {
	setArtistPageSetting: <Key extends keyof ArtistPageSettings>(
		key: Key,
		value: ArtistPageSettings[Key],
	) => void
	setSectionShown: (section: HideableSection, shown: boolean) => void
}

export const useArtistPageSettingsStore = create<ArtistPageSettingsStore>()(
	devtools(
		persist(
			(set) => ({
				...DEFAULT_ARTIST_PAGE_SETTINGS,
				setArtistPageSetting: (key, value) => set({ [key]: value }),
				setSectionShown: (section, shown) =>
					set(({ hiddenSections }) => {
						const others = hiddenSections.filter((hidden) => hidden !== section)
						return { hiddenSections: shown ? others : [...others, section] }
					}),
			}),
			{
				name: 'artist-page-settings-storage',
				storage: createJSONStorage(() => mmkvStateStorage),
			},
		),
	),
)
