package com.example.jellify

import android.app.Application
import android.util.Log
import com.margelo.nitro.app.ota.OtaBundle
import com.margelo.nitro.app.sentrynative.SentryNativeConfig
import com.margelo.nitro.storage.StorageModule
import com.margelo.nitroui.runtime.NitroApplication
import com.tencent.mmkv.MMKV
import io.sentry.android.core.SentryAndroid
import java.io.File
import java.security.MessageDigest
import org.json.JSONObject

private const val APP_SETTINGS_STORAGE_KEY = "app-settings-storage"
private const val DEFAULT_STORAGE_ID = "mmkv.default"

class MainApplication : Application(), NitroApplication {
  override val bundleFile: File?
    get() = OtaBundle.storedBundleFile(this)

  override fun onCreate() {
    super.onCreate()
    StorageModule.initialize(this)
    startCrashReporting()
  }

  private fun startCrashReporting() {
    if (BuildConfig.DEBUG) return

    try {
      if (!hasSendMetricsConsent()) return

      val dsn = BuildConfig.GLITCHTIP_DSN
      if (dsn.isEmpty()) return

      SentryAndroid.init(this) { options ->
        options.dsn = dsn
        SentryNativeConfig.apply(options)
      }
    } catch (e: Throwable) {
      Log.w("Jellify", "Unable to start crash reporting", e)
    }
  }

  private fun hasSendMetricsConsent(): Boolean {
    val digest = MessageDigest.getInstance("SHA-256").digest(DEFAULT_STORAGE_ID.toByteArray())
    val storageId = "nitro-ui-storage-" + digest.joinToString("") { "%02x".format(it) }
    val persisted = MMKV.mmkvWithID(storageId).decodeString(APP_SETTINGS_STORAGE_KEY) ?: return false
    return JSONObject(persisted).optJSONObject("state")?.optBoolean("sendMetrics", false) ?: false
  }
}
