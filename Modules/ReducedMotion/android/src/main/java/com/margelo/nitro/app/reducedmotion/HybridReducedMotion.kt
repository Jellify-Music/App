package com.margelo.nitro.app.reducedmotion

import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost

class HybridReducedMotion : HybridReducedMotionSpec() {
  companion object : HybridReducedMotionSpec.Companion {
    private var listener: Callback<(Boolean) -> Unit>? = null
    private var observer: ContentObserver? = null
    private var last = false

    private fun read(): Boolean {
      val resolver = AndroidHost.context.applicationContext.contentResolver
      return Settings.Global.getFloat(resolver, Settings.Global.TRANSITION_ANIMATION_SCALE, 1f) == 0f
    }

    override fun isEnabled(): Boolean = read()

    override fun setOnChange(listener: Callback<(Boolean) -> Unit>) {
      this.listener = listener
      if (observer != null) return
      last = read()
      val created =
        object : ContentObserver(Handler(Looper.getMainLooper())) {
          override fun onChange(selfChange: Boolean) {
            val enabled = read()
            if (enabled == last) return
            last = enabled
            this@Companion.listener?.callAndForget(enabled)
          }
        }
      AndroidHost.context.applicationContext.contentResolver.registerContentObserver(
        Settings.Global.getUriFor(Settings.Global.TRANSITION_ANIMATION_SCALE),
        false,
        created,
      )
      observer = created
    }
  }
}
