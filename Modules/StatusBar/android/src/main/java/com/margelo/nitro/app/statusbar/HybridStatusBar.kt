package com.margelo.nitro.app.statusbar

import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.WindowInsetsController
import androidx.core.view.WindowCompat
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost
import java.util.concurrent.atomic.AtomicInteger

class HybridStatusBar : HybridStatusBarSpec(), ActivityAttachment {
  private val handler = Handler(Looper.getMainLooper())
  private var style = StatusBarStyleName.DEFAULT
  private val modalCount = AtomicInteger(0)

  init {
    AndroidHost.register(this)
    refresh()
  }

  override fun setStyle(style: StatusBarStyleName) {
    this.style = style
    refresh()
  }

  override fun setModalOpen(open: Boolean) {
    modalCount.updateAndGet { if (open) it + 1 else maxOf(it - 1, 0) }
    refresh()
  }

  override fun getStyle(): StatusBarStyleName = style

  override fun getModalCount(): Double = modalCount.get().toDouble()

  @Suppress("DEPRECATION")
  override fun isDarkContent(): Boolean {
    val window = runCatching { AndroidHost.activity }.getOrNull()?.window ?: return false
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val appearance = window.insetsController?.systemBarsAppearance ?: 0
      appearance and WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS != 0
    } else {
      window.decorView.systemUiVisibility and View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR != 0
    }
  }

  override fun onActivityAttached(activity: FragmentActivity) {
    apply(activity)
  }

  override fun onActivityDetached() = Unit

  private fun refresh() {
    handler.post {
      val activity = runCatching { AndroidHost.activity }.getOrNull() ?: return@post
      apply(activity)
    }
  }

  private fun apply(activity: FragmentActivity) {
    WindowCompat.getInsetsController(activity.window, activity.window.decorView)
      .isAppearanceLightStatusBars = modalCount.get() == 0 && style == StatusBarStyleName.DARK
  }

  companion object : HybridStatusBarSpec.Companion {
    override fun constructor() = HybridStatusBar()
  }
}
