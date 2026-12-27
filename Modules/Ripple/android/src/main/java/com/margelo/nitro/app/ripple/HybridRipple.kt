package com.margelo.nitro.app.ripple

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.util.TypedValue
import android.view.MotionEvent
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.NitroViewGroup
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

/**
 * Draws a [RippleDrawable] as its foreground, pressed from the touches that pass through it to its children.
 *
 * Presses come from the touches dispatched through this view rather than its own click handling, so the children's
 * gesture recognizers still handle the touch: the ripple only shows it.
 */
private class RippleViewGroup(context: Context) : NitroViewGroup(context) {
  private val mask = GradientDrawable().apply { setColor(Color.WHITE) }

  val ripple = RippleDrawable(ColorStateList.valueOf(defaultColor(context)), null, mask)

  init {
    foreground = ripple
  }

  fun setRippleColor(color: Int?) {
    ripple.setColor(ColorStateList.valueOf(color ?: defaultColor(context)))
  }

  fun setRippleCornerRadius(points: Double) {
    mask.cornerRadius = (points * resources.displayMetrics.density).toFloat()
    ripple.invalidateSelf()
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        drawableHotspotChanged(event.x, event.y)
        isPressed = true
      }
      MotionEvent.ACTION_MOVE -> drawableHotspotChanged(event.x, event.y)
      MotionEvent.ACTION_UP,
      MotionEvent.ACTION_CANCEL -> isPressed = false
    }
    val handled = super.dispatchTouchEvent(event)
    // Nothing inside took the touch, so no more events will come to release the ripple
    if (event.actionMasked == MotionEvent.ACTION_DOWN && !handled) isPressed = false
    return handled
  }

  // The ripple is this view's alone: pressing it shouldn't press the views inside
  override fun dispatchSetPressed(pressed: Boolean) {}

  companion object {
    fun defaultColor(context: Context): Int {
      val value = TypedValue()
      return if (context.theme.resolveAttribute(android.R.attr.colorControlHighlight, value, true)) {
        value.data
      } else {
        Color.argb(0x1f, 0, 0, 0)
      }
    }
  }
}

class HybridRipple
private constructor(
  override val nativeState: ViewState,
  private val rippleView: RippleViewGroup,
) : HybridRippleSpec(), NativeView, ViewOperations by nativeState {
  override var rippleColor: Double? = null
    set(value) {
      field = value
      rippleView.setRippleColor(value?.let { argb(it.toLong()) })
    }

  override var rippleCornerRadius: Double = 0.0
    set(value) {
      field = value
      rippleView.setRippleCornerRadius(value)
    }

  init {
    nativeState.bind(this)
  }

  companion object : HybridRippleSpec.Companion {
    override fun constructor(): HybridRipple {
      val view = RippleViewGroup(AndroidHost.context)
      return HybridRipple(ViewState(view), view)
    }

    private fun argb(rgba: Long): Int =
      Color.argb(
        (rgba and 0xff).toInt(),
        ((rgba shr 24) and 0xff).toInt(),
        ((rgba shr 16) and 0xff).toInt(),
        ((rgba shr 8) and 0xff).toInt(),
      )
  }
}
