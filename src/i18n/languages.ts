import de from './locales/de.json'
import en from './locales/en.json'
import fr from './locales/fr.json'
import sk from './locales/sk.json'

/**
 * Translation resources, keyed by language code.
 *
 * English is the source language. Other locale files are written by Weblate,
 * and should be registered here when they're added. Strings Weblate hasn't
 * translated yet are empty, and fall back to English
 */
export const resources = {
	en: { translation: en },
	de: { translation: de },
	fr: { translation: fr },
	sk: { translation: sk },
} as const

export type Language = keyof typeof resources

export type LanguageSetting = Language | 'system'

/** Each language's name in that language, so it can be found whatever Jellify is set to */
export const LANGUAGE_NAMES: Record<Language, string> = {
	en: 'English',
	de: 'Deutsch',
	fr: 'Français',
	sk: 'Slovenčina',
}

export const LANGUAGES = Object.keys(resources) as Language[]
