package com.margelo.nitro.app.ota

import android.content.Context
import java.io.File

object OtaBundle {
  /** The downloaded bundle to run instead of the embedded one, or null. Also arms the crash guard. */
  @JvmStatic
  fun storedBundleFile(context: Context): File? {
    OtaCrashGuard.install(context)
    val path = OtaPreferences.create(context).unzippedPath
    if (path.isNullOrEmpty()) return null
    return File(path).takeIf { it.isFile }
  }
}
