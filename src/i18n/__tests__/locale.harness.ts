import { describe, expect, it } from 'nitro-ui-harness'
import i18n, { resources } from '..'

const deviceLocale = Intl.DateTimeFormat().resolvedOptions().locale
const deviceLanguage = deviceLocale.split(/[-_]/)[0]

describe('device locale', () => {
	it('is reported by Hermes Intl as a BCP 47 tag', () => {
		expect(deviceLocale).toMatch(/^[a-z]{2,3}([-_][A-Za-z0-9]+)*$/)
	})

	it('is the language i18n initialised with', () => {
		expect(i18n.options.lng).toBe(deviceLanguage)
	})

	it('translates with the device language when registered, English otherwise', () => {
		const registered = deviceLanguage in resources
		const english = resources.en.translation.navigation.home
		// Strings Weblate hasn't translated yet are empty and fall back to English
		const expected =
			(registered &&
				resources[deviceLanguage as keyof typeof resources].translation.navigation.home) ||
			english
		expect(i18n.t('navigation.home')).toBe(expected)
	})

	it('has strings available synchronously', () => {
		expect(i18n.isInitialized).toBe(true)
	})
})
