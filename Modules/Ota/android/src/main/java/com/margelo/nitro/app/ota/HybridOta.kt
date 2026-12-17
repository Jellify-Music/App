package com.margelo.nitro.app.ota

import android.content.Context
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.AndroidHost

class HybridOta : HybridOtaSpec() {
  private val context: Context
    get() = AndroidHost.context.applicationContext

  private val manager by lazy { OtaManager(context) }

  override fun getAppVersion(): String = OtaPreferences.appVersionName(context)

  override fun checkForUpdates(versionCheckUrl: String): Promise<Boolean> =
    Promise.parallel { manager.checkForUpdates(versionCheckUrl) }

  override fun downloadZipFromUrl(
    downloadUrl: String,
    onProgress: Callback<(received: Double, total: Double) -> Unit>?,
    bundleFilePath: String?,
  ): Promise<String> =
    Promise.parallel {
      manager.downloadAndUnzip(
        downloadUrl,
        onProgress?.let { callback ->
          { received, total -> callback(received.toDouble(), total.toDouble()) }
        },
        bundleFilePath,
      )
    }

  override fun getStoredOtaVersion(): String? = manager.storedVersion

  override fun getStoredUnzippedPath(): String? = manager.storedPath

  override fun supportsPatches(): Boolean = true

  override fun rollbackToPreviousBundle(): Promise<Boolean> =
    Promise.parallel {
      manager.rollBack("manual")
      true
    }

  override fun confirmBundle() = manager.confirm()

  override fun getBlacklistedVersions(): Promise<String> =
    Promise.parallel { manager.blacklistedVersionsJson }

  override fun getRollbackHistory(): Promise<String> =
    Promise.parallel { manager.rollbackHistoryJson }

  override fun markCurrentBundleAsBad(reason: String): Promise<Unit> =
    Promise.parallel { manager.markCurrentBundleAsBad(reason) }

  override fun getNotifiedRollbackCount(): Double = manager.notifiedRollbackCount.toDouble()

  override fun acknowledgeRollbackHistory() {
    manager.notifiedRollbackCount = manager.rollbackHistoryLength
  }

  companion object : HybridOtaSpec.Companion {
    override fun constructor() = HybridOta()
  }
}
