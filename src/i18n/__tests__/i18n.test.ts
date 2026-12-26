/// <reference types="bun" />

import { afterEach, describe, expect, test } from 'bun:test'
import i18n, { resources } from '..'
import { useAppSettingsStore } from '../../stores/settings/app'
import { LANGUAGE_NAMES, LANGUAGES } from '../languages'
import en from '../locales/en.json'
import fr from '../locales/fr.json'
import sk from '../locales/sk.json'

describe('i18n', () => {
	afterEach(async () => {
		useAppSettingsStore.setState({ language: 'system' })
		await i18n.changeLanguage('en')
	})

	test('registers en, de, fr and sk', () => {
		expect(Object.keys(resources)).toEqual(['en', 'de', 'fr', 'sk'])
	})

	test('initialises synchronously with English fallback', () => {
		expect(i18n.isInitialized).toBe(true)
		expect(i18n.options.fallbackLng).toEqual(['en'])
		expect(i18n.t('navigation.home')).toBe('Home')
	})

	test('does not escape interpolated values', () => {
		expect(i18n.t('storage.freed', { size: '<1 MB>' })).toBe('Freed <1 MB>')
		expect(i18n.t('instantMix.title', { name: 'Rock & Roll' })).toBe('Rock & Roll Mix')
	})

	test('uses _one and _other plural suffixes', () => {
		expect(i18n.t('common.trackCount', { count: 1 })).toBe('1 Track')
		expect(i18n.t('common.trackCount', { count: 3 })).toBe('3 Tracks')
	})

	test('translates to Slovak and falls back to English for unregistered languages', async () => {
		await i18n.changeLanguage('sk')
		expect(i18n.t('navigation.home')).toBe(sk.navigation.home)
		await i18n.changeLanguage('es')
		expect(i18n.t('navigation.home')).toBe(en.navigation.home)
	})

	test('names every registered language', () => {
		expect(Object.keys(LANGUAGE_NAMES)).toEqual(LANGUAGES)
	})

	test('follows the language setting, and the device again on system', () => {
		const deviceLanguage = Intl.DateTimeFormat().resolvedOptions().locale.split(/[-_]/)[0]
		useAppSettingsStore.getState().setLanguage('sk')
		expect(i18n.t('navigation.home')).toBe(sk.navigation.home)
		useAppSettingsStore.getState().setLanguage('system')
		expect(i18n.language).toBe(deviceLanguage)
	})

	test('falls back to English for strings Weblate has not translated yet', async () => {
		await i18n.changeLanguage('fr')
		expect(i18n.t('navigation.home')).toBe(fr.navigation.home)
		expect(i18n.t('settings.appearance.colorPresets.cyberpunk')).toBe('Cyberpunk')
		await i18n.changeLanguage('de')
		expect(i18n.t('navigation.home')).toBe(en.navigation.home)
	})
})
