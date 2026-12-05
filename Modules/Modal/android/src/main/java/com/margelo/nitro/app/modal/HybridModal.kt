package com.margelo.nitro.app.modal

import android.app.Activity
import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.util.DisplayMetrics
import android.view.ViewGroup
import android.view.Window
import android.view.WindowManager
import android.view.animation.AccelerateInterpolator
import androidx.activity.ComponentDialog
import androidx.activity.OnBackPressedCallback
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.Frame
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.NitroViewGroup
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

private class ModalContentView(context: Context) : NitroViewGroup(context) {
  var onSizeChange: ((Int, Int) -> Unit)? = null

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    onSizeChange?.invoke(w, h)
  }
}

class HybridModal
private constructor(
  override val nativeState: ViewState,
  private val contentState: ViewState,
  private val content: ModalContentView,
) : HybridModalSpec(), NativeView, ViewOperations by nativeState {
  private var dialog: ComponentDialog? = null
  private var dismissing = false

  override var visible = false
  override var transparent = false
  override var animationType = ModalAnimationType.NONE
  override var onRequestClose: Callback<() -> Unit>? = null
  override var onDismiss: Callback<() -> Unit>? = null

  override var onWindowSizeChange: Callback<(size: ModalWindowSize) -> Unit>? = null
    set(value) {
      field = value
      if (value != null) emitWindowSize(windowSize())
    }

  init {
    nativeState.bind(this)
    contentState.bind(this)
    content.onSizeChange = { width, height ->
      val density = contentState.density
      emitWindowSize(ModalWindowSize(width / density.toDouble(), height / density.toDouble()))
    }
  }

  override fun afterUpdate() {
    nativeState.afterUpdate()
    if (visible) show() else hide()
  }

  override fun setFrame(frame: Frame) {}

  override fun appendChild(child: HybridViewSpec) = contentState.appendChild(child)

  override fun insertBefore(child: HybridViewSpec, beforeChild: HybridViewSpec) =
    contentState.insertBefore(child, beforeChild)

  override fun removeChild(child: HybridViewSpec) = contentState.removeChild(child)

  private fun emitWindowSize(size: ModalWindowSize) {
    onWindowSizeChange?.callAndForget(size)
  }

  private fun windowSize(): ModalWindowSize {
    val activity = AndroidHost.activity
    val density = activity.resources.displayMetrics.density.toDouble()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val bounds = activity.windowManager.currentWindowMetrics.bounds
      return ModalWindowSize(bounds.width() / density, bounds.height() / density)
    }
    val metrics = DisplayMetrics()
    @Suppress("DEPRECATION") activity.windowManager.defaultDisplay.getRealMetrics(metrics)
    return ModalWindowSize(metrics.widthPixels / density, metrics.heightPixels / density)
  }

  private fun show() {
    val current = dialog
    if (current != null && !dismissing) {
      applyWindowOptions(current)
      return
    }
    if (current != null) release(current)
    val activity = AndroidHost.activity
    if (activity.isFinishing) return
    emitWindowSize(windowSize())
    val next = ComponentDialog(activity, android.R.style.Theme_Translucent_NoTitleBar)
    dialog = next
    next.setContentView(content, ViewGroup.LayoutParams(MATCH_PARENT, MATCH_PARENT))
    next.onBackPressedDispatcher.addCallback(
      next,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          onRequestClose?.callAndForget()
        }
      },
    )
    val window = checkNotNull(next.window)
    window.setLayout(MATCH_PARENT, MATCH_PARENT)
    window.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
    window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS)
    window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS)
    WindowCompat.setDecorFitsSystemWindows(window, false)
    window.statusBarColor = Color.TRANSPARENT
    applyNavigationBar(window, activity)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      window.attributes.layoutInDisplayCutoutMode =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R)
          WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
        else WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
    }
    applyWindowOptions(next)
    val activityBars = WindowInsetsControllerCompat(activity.window, activity.window.decorView)
    WindowInsetsControllerCompat(window, window.decorView).apply {
      isAppearanceLightStatusBars = activityBars.isAppearanceLightStatusBars
      isAppearanceLightNavigationBars = activityBars.isAppearanceLightNavigationBars
    }
    val fade = animationType == ModalAnimationType.FADE
    content.animate().cancel()
    content.alpha = if (fade) 0f else 1f
    next.show()
    if (fade) fadeTo(1f)
  }

  private fun applyNavigationBar(window: Window, activity: Activity) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      window.navigationBarColor = Color.TRANSPARENT
      return
    }
    val dark =
      (activity.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
        Configuration.UI_MODE_NIGHT_YES
    val lightBars = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !dark
    window.navigationBarColor = if (lightBars) LIGHT_NAVIGATION_BAR else DARK_NAVIGATION_BAR
    WindowInsetsControllerCompat(window, window.decorView).isAppearanceLightNavigationBars =
      lightBars
  }

  private fun applyWindowOptions(target: ComponentDialog) {
    val window = checkNotNull(target.window)
    if (transparent) {
      window.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
    } else {
      window.setDimAmount(0.5f)
      window.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
    }
  }

  private fun hide() {
    val current = dialog ?: return
    if (dismissing) return
    if (animationType != ModalAnimationType.FADE) {
      release(current)
      onDismiss?.callAndForget()
      return
    }
    dismissing = true
    fadeTo(0f) {
      if (dialog === current) {
        release(current)
        onDismiss?.callAndForget()
      }
    }
  }

  private fun fadeTo(alpha: Float, end: (() -> Unit)? = null) {
    val duration = content.resources.getInteger(android.R.integer.config_shortAnimTime).toLong()
    val animation = content.animate().alpha(alpha).setDuration(duration)
    animation.interpolator = AccelerateInterpolator()
    animation.withEndAction { end?.invoke() }
    animation.start()
  }

  private fun release(target: ComponentDialog) {
    content.animate().cancel()
    dialog = null
    dismissing = false
    if (target.isShowing) target.dismiss()
    (content.parent as? ViewGroup)?.removeView(content)
    content.alpha = 1f
  }

  companion object : HybridModalSpec.Companion {
    private val LIGHT_NAVIGATION_BAR = Color.argb(0xe6, 0xFF, 0xFF, 0xFF)
    private val DARK_NAVIGATION_BAR = Color.argb(0x80, 0x1b, 0x1b, 0x1b)
    private const val MATCH_PARENT = ViewGroup.LayoutParams.MATCH_PARENT

    override fun constructor(): HybridModal {
      val context = AndroidHost.context
      val placeholder = NitroViewGroup(context)
      val content = ModalContentView(context)
      return HybridModal(ViewState(placeholder), ViewState(content), content)
    }
  }
}
