import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { useAppSettingsStore } from '../stores/settings/app'
import { resources, type LanguageSetting } from './languages'

export { resources }

/**
 * Uses Hermes' Intl support to read the device language, so no native
 * module is needed and translation updates can ship over OTA.
 *
 * Hermes doesn't implement Intl.Locale, so the language subtag is
 * parsed from the BCP 47 tag directly
 *
 * @see {@link https://github.com/facebook/hermes/blob/main/doc/IntlAPIs.md | Hermes Intl APIs}
 */
const deviceLanguage = Intl.DateTimeFormat().resolvedOptions().locale.split(/[-_]/)[0]

const resolveLanguage = (setting: LanguageSetting) =>
	setting === 'system' ? deviceLanguage : setting

i18n.use(initReactI18next).init({
	resources,
	lng: resolveLanguage(useAppSettingsStore.getState().language),
	fallbackLng: 'en',
	// Resources are bundled, so initialize synchronously. Navigation options
	// and services translate strings when their modules load
	initAsync: false,
	interpolation: {
		// React already escapes rendered values
		escapeValue: false,
	},
})

useAppSettingsStore.subscribe(({ language }, previous) => {
	if (language !== previous.language) i18n.changeLanguage(resolveLanguage(language))
})

export default i18n
