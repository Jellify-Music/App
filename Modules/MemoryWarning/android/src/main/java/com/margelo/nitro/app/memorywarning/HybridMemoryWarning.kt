package com.margelo.nitro.app.memorywarning

import android.content.ComponentCallbacks2
import android.content.res.Configuration
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost

class HybridMemoryWarning : HybridMemoryWarningSpec() {
  companion object : HybridMemoryWarningSpec.Companion {
    private var listener: Callback<() -> Unit>? = null
    private var callbacks: ComponentCallbacks2? = null

    override fun setOnMemoryWarning(listener: Callback<() -> Unit>) {
      this.listener = listener
      if (callbacks != null) return
      val created =
        object : ComponentCallbacks2 {
          override fun onTrimMemory(level: Int) {
            if (
              level == ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL ||
                level >= ComponentCallbacks2.TRIM_MEMORY_BACKGROUND
            ) {
              this@Companion.listener?.callAndForget()
            }
          }

          override fun onLowMemory() {
            this@Companion.listener?.callAndForget()
          }

          override fun onConfigurationChanged(newConfig: Configuration) {}
        }
      AndroidHost.context.applicationContext.registerComponentCallbacks(created)
      callbacks = created
    }
  }
}
