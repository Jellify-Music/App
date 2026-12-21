package com.jellify

import android.app.Application
import android.util.Log
import com.margelo.nitro.app.ota.OtaBundle
import com.margelo.nitro.app.sentrynative.SentryNativeConfig
import com.margelo.nitro.storage.StorageModule
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.OTABundleDescriptor
import com.margelo.nitroui.runtime.OTABundleProvider
import com.tencent.mmkv.MMKV
import io.sentry.android.core.SentryAndroid
import org.json.JSONObject

private const val APP_SETTINGS_STORAGE_KEY = "app-settings-storage"

class MainApplication : Application() {
  override fun onCreate() {
    super.onCreate()
    LegacyStorage.migrate(this)
    // Set before anything starts JavaScript: the Activity, or a media service starting it without one.
    NitroActivity.otaBundleProvider = StoredOtaBundle(this)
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
    val persisted = MMKV.mmkvWithID(nitroStorageId(DEFAULT_STORAGE_ID)).decodeString(APP_SETTINGS_STORAGE_KEY) ?: return false
    return JSONObject(persisted).optJSONObject("state")?.optBoolean("sendMetrics", false) ?: false
  }
}

/** Starts the downloaded OTA update, when one is stored, instead of the embedded bundle. */
private class StoredOtaBundle(private val application: Application) : OTABundleProvider {
  override fun resolveBundle(embeddedAssetName: String): OTABundleDescriptor? {
    val file = OtaBundle.storedBundleFile(application) ?: return null
    return OTABundleDescriptor(filePath = file.absolutePath, sourceURL = file.absolutePath, isOTA = true)
  }
}
