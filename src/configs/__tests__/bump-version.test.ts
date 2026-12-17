import { expect, test } from 'bun:test'
import { applyAndroidVersionCode, applyIOSVersion, bumpSemver } from '../../../scripts/bump-version'

test('bumps like react-native bump-version', () => {
	expect(bumpSemver('1.4.2', 'major')).toBe('2.0.0')
	expect(bumpSemver('1.4.2', 'minor')).toBe('1.5.0')
	expect(bumpSemver('1.4.2', 'patch')).toBe('1.4.3')
	expect(() => bumpSemver('1.4', 'patch')).toThrow()
})

test('sets every iOS target to the new version and build', () => {
	const pbxproj = [
		'MARKETING_VERSION = 1.4.2;',
		'CURRENT_PROJECT_VERSION = 323;',
		'MARKETING_VERSION = 2.0;',
		'CURRENT_PROJECT_VERSION = 323;',
	].join('\n')
	expect(applyIOSVersion(pbxproj, '2.0.0', 324)).toBe(
		[
			'MARKETING_VERSION = 2.0.0;',
			'CURRENT_PROJECT_VERSION = 324;',
			'MARKETING_VERSION = 2.0.0;',
			'CURRENT_PROJECT_VERSION = 324;',
		].join('\n'),
	)
})

test('sets the Android versionCode', () => {
	expect(applyAndroidVersionCode('a=b\nversionCode=213\n', 214)).toBe('a=b\nversionCode=214\n')
})
