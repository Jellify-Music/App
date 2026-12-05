package com.margelo.nitro.app.ota

import android.content.Context
import android.util.Log

internal object OtaCrashGuard {
  private var installed = false

  @Synchronized
  fun install(context: Context) {
    if (installed) return
    installed = true
    val preferences = OtaPreferences.create(context.applicationContext)
    val previous = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
      if (preferences.pendingValidation) {
        Log.w("NitroOta", "Crash while the bundle is unconfirmed, rolling back", throwable)
        runCatching { preferences.rollBack("crash_detected") }
      }
      previous?.uncaughtException(thread, throwable)
    }
  }
}
