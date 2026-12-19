package com.margelo.nitro.app.backhandler

import android.os.Handler
import android.os.Looper
import androidx.activity.OnBackPressedCallback
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost

class HybridBackHandler : HybridBackHandlerSpec(), ActivityAttachment {
  private val main = Handler(Looper.getMainLooper())
  private var onBack: Callback<() -> Unit>? = null
  private var registered: OnBackPressedCallback? = null

  init {
    AndroidHost.register(this)
  }

  override fun setHandler(onBack: Callback<() -> Unit>?) {
    main.post {
      this.onBack = onBack
      install()
    }
  }

  override fun onActivityAttached(activity: FragmentActivity) {
    install()
  }

  override fun onActivityDetached() {
    registered?.remove()
    registered = null
  }

  private fun install() {
    registered?.remove()
    registered = null
    val handler = onBack ?: return
    val activity = runCatching { AndroidHost.activity }.getOrNull() ?: return
    val callback =
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          handler.callAndForget()
        }
      }
    activity.onBackPressedDispatcher.addCallback(callback)
    registered = callback
  }

  companion object : HybridBackHandlerSpec.Companion {
    override fun constructor() = HybridBackHandler()
  }
}
