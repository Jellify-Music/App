import { Alert } from 'app-alert'
import { githubOTA, OTAUpdateManager } from 'app-ota'
import { Platform } from 'nitro-ui-core'
import OTA_GITHUB_URL from '../../configs/ota.config'
import i18n from '../../i18n'
import navigationRef from '../../screens/navigation'
import { applyHapticFeedback } from '../../utils/haptics'

export const downloadPRUpdate = (prNumber: number) => {
	const gitBranch = `PULL_REQUEST_${prNumber}_${Platform.OS}`
	const { downloadUrl, versionUrl } = githubOTA({
		githubUrl: OTA_GITHUB_URL,
		otaVersionPath: 'ota.version.json',
		ref: gitBranch,
	})
	const otaManager = new OTAUpdateManager(downloadUrl, versionUrl)

	otaManager
		.downloadUpdate()
		.then(() => {
			applyHapticFeedback('success')
			navigationRef.navigate('Ota', { pullRequest: true })
		})
		.catch(() => {
			applyHapticFeedback('fatal')
			Alert.alert(i18n.t('ota.prNotAvailable'))
		})
}
