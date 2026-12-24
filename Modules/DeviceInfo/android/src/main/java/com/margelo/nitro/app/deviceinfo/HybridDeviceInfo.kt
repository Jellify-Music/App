package com.margelo.nitro.app.deviceinfo

import android.annotation.SuppressLint
import android.os.Build
import android.os.Environment
import android.provider.Settings
import com.margelo.nitro.renderer.AndroidHost

class HybridDeviceInfo : HybridDeviceInfoSpec() {
  private val contentResolver
    get() = AndroidHost.context.applicationContext.contentResolver

  @SuppressLint("HardwareIds")
  override fun getUniqueId(): String =
    Settings.Secure.getString(contentResolver, Settings.Secure.ANDROID_ID)

  override fun getDeviceName(): String {
    try {
      if (Build.VERSION.SDK_INT <= 31) {
        Settings.Secure.getString(contentResolver, "bluetooth_name")?.let { return it }
      }
      if (Build.VERSION.SDK_INT >= 25) {
        Settings.Global.getString(contentResolver, Settings.Global.DEVICE_NAME)?.let { return it }
      }
    } catch (e: Exception) {
    }
    return "unknown"
  }

  override fun getDisplayScale(): Double =
    AndroidHost.context.resources.displayMetrics.density.toDouble()

  override fun getBundleId(): String = AndroidHost.context.packageName

  override fun getSdCardDirectory(): String? =
    AndroidHost.context
      .getExternalFilesDirs(null)
      .filterNotNull()
      .firstOrNull {
        Environment.isExternalStorageRemovable(it) &&
          Environment.getExternalStorageState(it) == Environment.MEDIA_MOUNTED
      }?.path

  companion object : HybridDeviceInfoSpec.Companion {
    override fun constructor() = HybridDeviceInfo()
  }
}
