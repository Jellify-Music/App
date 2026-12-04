package com.margelo.nitro.app.statusbar

import android.os.Handler
import android.os.Looper
import androidx.core.view.WindowCompat
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost

class HybridStatusBar : HybridStatusBarSpec(), ActivityAttachment {
  private val handler = Handler(Looper.getMainLooper())
  private var style = StatusBarStyleName.DEFAULT
  private var initialLightBars: Boolean? = null

  init {
    AndroidHost.register(this)
  }

  override fun setStyle(style: StatusBarStyleName) {
    this.style = style
    handler.post {
      val activity = runCatching { AndroidHost.activity }.getOrNull() ?: return@post
      apply(activity)
    }
  }

  override fun getStyle(): StatusBarStyleName = style

  override fun onActivityAttached(activity: FragmentActivity) = apply(activity)

  override fun onActivityDetached() = Unit

  private fun apply(activity: FragmentActivity) {
    val controller = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
    val initial = initialLightBars ?: controller.isAppearanceLightStatusBars.also { initialLightBars = it }
    controller.isAppearanceLightStatusBars =
      when (style) {
        StatusBarStyleName.LIGHT -> false
        StatusBarStyleName.DARK -> true
        StatusBarStyleName.DEFAULT -> initial
      }
  }

  companion object : HybridStatusBarSpec.Companion {
    override fun constructor() = HybridStatusBar()
  }
}
