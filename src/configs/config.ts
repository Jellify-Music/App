import { Platform } from 'nitro-ui-core'
import { APP_VERSION, BUILD_NUMBERS, Config, RELEASE_NAMES } from './env.generated'

const IS_MAESTRO_BUILD = Config.IS_MAESTRO_BUILD === 'true'
const GLITCHTIP_DSN = Config.GLITCHTIP_DSN ?? ''
const TELEMETRYDECK_APPID = Config.TELEMETRYDECK_APPID ?? ''

/**
 * Indicates a F-Droid / FOSS build, one compiled without proprietary Google libraries (e.g. Google Cast)
 */
const IS_FOSS_BUILD = Config.IS_FOSS_BUILD === 'true'

export { IS_MAESTRO_BUILD, GLITCHTIP_DSN, TELEMETRYDECK_APPID, IS_FOSS_BUILD }

const BUILD_NUMBER = Platform.OS === 'android' ? BUILD_NUMBERS.android : BUILD_NUMBERS.ios

export { APP_VERSION, BUILD_NUMBER }

export const SENTRY_RELEASE = Platform.OS === 'android' ? RELEASE_NAMES.android : RELEASE_NAMES.ios
export const SENTRY_DIST = String(BUILD_NUMBER)

export const MONOCHROME_ICON_URL =
	'https://raw.githubusercontent.com/Jellify-Music/App/refs/heads/main/assets/monochrome-logo.svg'

export const GITHUB_ORG_URL = 'https://github.com/Jellify-Music'

export const WEBSITE_URL = 'https://jellify.app'
