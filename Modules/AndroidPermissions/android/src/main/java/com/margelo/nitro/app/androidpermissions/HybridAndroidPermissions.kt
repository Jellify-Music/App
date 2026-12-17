package com.margelo.nitro.app.androidpermissions

import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost
import java.util.UUID

class HybridAndroidPermissions : HybridAndroidPermissionsSpec() {
  override fun getApiLevel(): Double = Build.VERSION.SDK_INT.toDouble()

  override fun request(permission: String): Promise<Boolean> {
    val promise = Promise<Boolean>()
    val activity = runCatching { AndroidHost.activity }.getOrNull()
    if (activity == null) {
      promise.resolve(false)
      return promise
    }
    activity.runOnUiThread {
      if (ContextCompat.checkSelfPermission(activity, permission) == PackageManager.PERMISSION_GRANTED) {
        promise.resolve(true)
        return@runOnUiThread
      }
      val registry = activity.activityResultRegistry
      var launcher: ActivityResultLauncher<String>? = null
      launcher =
        registry.register("nitro-permission-${UUID.randomUUID()}", ActivityResultContracts.RequestPermission()) { granted ->
          launcher?.unregister()
          promise.resolve(granted)
        }
      launcher.launch(permission)
    }
    return promise
  }

  companion object : HybridAndroidPermissionsSpec.Companion {
    override fun constructor() = HybridAndroidPermissions()
  }
}
