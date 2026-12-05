import { Platform } from 'nitro-ui-core'
import { githubOTA } from 'app-ota'
import { APP_VERSION, GITHUB_ORG_URL } from './config'
import { Config } from './env.generated'

export const OTA_UPDATE_ENABLED = Config.OTA_UPDATE_ENABLED === 'true'

export const OTA_GITHUB_URL = `${GITHUB_ORG_URL}/App-Bundles`

const version = APP_VERSION

const gitBranch = `nitro_${version}_${Platform.OS}`

const { downloadUrl, versionUrl } = githubOTA({
	githubUrl: OTA_GITHUB_URL,
	otaVersionPath: 'ota.version.json',
	ref: gitBranch,
})

export const OTA_DOWNLOAD_URL = downloadUrl
export const OTA_VERSION_URL = versionUrl

export default OTA_GITHUB_URL
