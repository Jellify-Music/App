package com.margelo.nitro.app.modal

import android.animation.ValueAnimator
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
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.ActivityAttachment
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
) : HybridModalSpec(), NativeView, ViewOperations by nativeState, ActivityAttachment {
  private var dialog: ComponentDialog? = null
  private var dismissing = false
  private var owesDismiss = false
  private var dimAnimator: ValueAnimator? = null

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
    AndroidHost.register(this)
    content.onSizeChange = { width, height ->
      val density = contentState.density
      emitWindowSize(ModalWindowSize(width / density.toDouble(), height / density.toDouble()))
    }
  }

  override fun onActivityAttached(activity: FragmentActivity) {
    if (visible) show()
  }

  override fun onActivityDetached() {
    dialog?.let { release(it) }
    if (!visible) emitDismiss()
  }

  override fun afterUpdate() {
    nativeState.afterUpdate()
    if (visible) {
      owesDismiss = true
      show()
    } else {
      hide()
    }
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
    val fade = animationType == ModalAnimationType.FADE
    applyWindowOptions(next, if (fade) 0f else DIM_AMOUNT)
    content.animate().cancel()
    content.alpha = if (fade) 0f else 1f
    next.show()
    applySystemAppearance(window, activity)
    if (fade) {
      fadeTo(1f)
      fadeDim(next, 0f, DIM_AMOUNT)
    }
  }

  private fun applyNavigationBar(window: Window, activity: Activity) {
    val dark =
      (activity.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
        Configuration.UI_MODE_NIGHT_YES
    val lightBars = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !dark
    window.navigationBarColor =
      when {
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> Color.TRANSPARENT
        lightBars -> LIGHT_NAVIGATION_BAR
        else -> DARK_NAVIGATION_BAR
      }
    WindowInsetsControllerCompat(window, window.decorView).isAppearanceLightNavigationBars =
      lightBars
  }

  @Suppress("DEPRECATION")
  private fun applySystemAppearance(window: Window, activity: Activity) {
    if (Build.VERSION.SDK_INT > Build.VERSION_CODES.R) {
      val activityBars = WindowInsetsControllerCompat(activity.window, activity.window.decorView)
      val dialogBars = WindowInsetsControllerCompat(window, window.decorView)
      activityBars.systemBarsBehavior =
        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      dialogBars.systemBarsBehavior =
        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      dialogBars.isAppearanceLightStatusBars = activityBars.isAppearanceLightStatusBars
      activity.window.decorView.rootWindowInsets?.let { insets ->
        val activityInsets = WindowInsetsCompat.toWindowInsetsCompat(insets)
        for (type in SYSTEM_BAR_TYPES) {
          if (activityInsets.isVisible(type)) dialogBars.show(type) else dialogBars.hide(type)
        }
      }
    } else {
      window.decorView.systemUiVisibility = activity.window.decorView.systemUiVisibility
    }
  }

  private fun applyWindowOptions(target: ComponentDialog, dim: Float = DIM_AMOUNT) {
    val window = checkNotNull(target.window)
    if (transparent) {
      window.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
    } else {
      if (dimAnimator?.isRunning != true) window.setDimAmount(dim)
      window.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
    }
  }

  private fun hide() {
    val current = dialog
    if (current == null) {
      emitDismiss()
      return
    }
    if (dismissing) return
    if (animationType != ModalAnimationType.FADE) {
      release(current)
      emitDismiss()
      return
    }
    dismissing = true
    fadeDim(current, DIM_AMOUNT, 0f)
    fadeTo(0f) {
      if (dialog === current) {
        release(current)
        emitDismiss()
      }
    }
  }

  private fun emitDismiss() {
    if (!owesDismiss) return
    owesDismiss = false
    onDismiss?.callAndForget()
  }

  private fun fadeTo(alpha: Float, end: (() -> Unit)? = null) {
    val duration = content.resources.getInteger(android.R.integer.config_shortAnimTime).toLong()
    val animation = content.animate().alpha(alpha).setDuration(duration)
    animation.interpolator = AccelerateInterpolator()
    animation.withEndAction { end?.invoke() }
    animation.start()
  }

  private fun fadeDim(target: ComponentDialog, from: Float, to: Float) {
    if (transparent) return
    val window = target.window ?: return
    dimAnimator?.cancel()
    window.setDimAmount(from)
    val duration = content.resources.getInteger(android.R.integer.config_shortAnimTime).toLong()
    dimAnimator =
      ValueAnimator.ofFloat(from, to).apply {
        this.duration = duration
        interpolator = AccelerateInterpolator()
        addUpdateListener { window.setDimAmount(it.animatedValue as Float) }
        start()
      }
  }

  private fun release(target: ComponentDialog) {
    dimAnimator?.cancel()
    dimAnimator = null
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
    private const val DIM_AMOUNT = 0.5f
    private const val MATCH_PARENT = ViewGroup.LayoutParams.MATCH_PARENT
    private val SYSTEM_BAR_TYPES =
      listOf(WindowInsetsCompat.Type.statusBars(), WindowInsetsCompat.Type.navigationBars())

    override fun constructor(): HybridModal {
      val context = AndroidHost.context
      val placeholder = NitroViewGroup(context)
      val content = ModalContentView(context)
      return HybridModal(ViewState(placeholder), ViewState(content), content)
    }
  }
}
