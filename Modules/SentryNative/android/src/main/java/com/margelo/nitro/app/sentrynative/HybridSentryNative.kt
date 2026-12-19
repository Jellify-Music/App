package com.margelo.nitro.app.sentrynative

import android.content.Context
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost
import io.sentry.ScopesAdapter
import io.sentry.Sentry
import io.sentry.android.core.InternalSentrySdk
import io.sentry.android.core.SentryAndroid
import io.sentry.android.core.SentryAndroidOptions
import org.json.JSONObject

class HybridSentryNative : HybridSentryNativeSpec() {
  private val context: Context
    get() = AndroidHost.context.applicationContext

  override fun start(options: SentryNativeOptions): Boolean {
    val dsn = options.dsn.trim()
    if (dsn.isEmpty()) return false

    SentryAndroid.init(context) { sentryOptions ->
      sentryOptions.dsn = dsn
      sentryOptions.environment = options.environment
      sentryOptions.isSendDefaultPii = options.sendDefaultPii
      sentryOptions.isEnableAutoSessionTracking = options.enableAutoSessionTracking
      sentryOptions.isEnableUncaughtExceptionHandler = options.enableCrashHandler
      sentryOptions.isAttachStacktrace = options.attachStacktrace
      SentryNativeConfig.apply(sentryOptions)
    }
    return true
  }

  override fun close() {
    Sentry.close()
  }

  override fun isEnabled(): Boolean = Sentry.isEnabled()

  override fun isSessionTrackingEnabled(): Boolean =
    Sentry.isEnabled() && ScopesAdapter.getInstance().options.isEnableAutoSessionTracking

  override fun fetchContext(): Promise<String> =
    Promise.parallel {
      val options = ScopesAdapter.getInstance().options
      if (!Sentry.isEnabled() || options !is SentryAndroidOptions) return@parallel ""

      val scope = InternalSentrySdk.serializeScope(context, options, InternalSentrySdk.getCurrentScope())
      val result = JSONObject(scope)
      result.remove("breadcrumbs")
      val info = context.packageManager.getPackageInfo(context.packageName, 0)
      @Suppress("DEPRECATION")
      val build = info.versionCode.toString()
      result.put(
        "release",
        JSONObject()
          .put("id", context.packageName)
          .put("version", info.versionName)
          .put("build", build),
      )
      result.toString()
    }

  companion object : HybridSentryNativeSpec.Companion {
    override fun constructor(): HybridSentryNative = HybridSentryNative()
  }
}
