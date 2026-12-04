package com.margelo.nitro.app.vectorgraphics

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.view.animation.DecelerateInterpolator
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.NitroViewGroup
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState
import kotlin.math.min
import kotlin.math.roundToInt

private class ProgressRingView(context: Context) : NitroViewGroup(context) {
  private val paint =
    Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeCap = Paint.Cap.ROUND
    }
  private val oval = RectF()
  private var animator: ValueAnimator? = null
  private var shown = 0f
  var strokeWidthPx = 0f
  var ringColor: Int? = null

  init {
    setWillNotDraw(false)
  }

  fun setProgress(progress: Float, animated: Boolean) {
    val target = progress.coerceIn(0f, 1f)
    animator?.cancel()
    if (!animated || !isAttachedToWindow) {
      shown = target
      invalidate()
      return
    }
    animator =
      ValueAnimator.ofFloat(shown, target).apply {
        duration = 300
        interpolator = DecelerateInterpolator(1f)
        addUpdateListener {
          shown = it.animatedValue as Float
          invalidate()
        }
        start()
      }
  }

  override fun onDetachedFromWindow() {
    animator?.cancel()
    super.onDetachedFromWindow()
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val state = tag as ViewState
    val density = resources.displayMetrics.density
    val width =
      if (MeasureSpec.getMode(widthMeasureSpec) == MeasureSpec.UNSPECIFIED)
        (state.layoutFrame.width * density).roundToInt()
      else MeasureSpec.getSize(widthMeasureSpec)
    val height =
      if (MeasureSpec.getMode(heightMeasureSpec) == MeasureSpec.UNSPECIFIED)
        (state.layoutFrame.height * density).roundToInt()
      else MeasureSpec.getSize(heightMeasureSpec)
    setMeasuredDimension(width, height)
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {}

  override fun dispatchDraw(canvas: Canvas) {
    super.dispatchDraw(canvas)
    val color = ringColor ?: return
    val radius = (min(width, height) - strokeWidthPx) / 2f
    if (radius <= 0f || shown <= 0f) return
    val cx = width / 2f
    val cy = height / 2f
    oval.set(cx - radius, cy - radius, cx + radius, cy + radius)
    paint.color = color
    paint.strokeWidth = strokeWidthPx
    canvas.drawArc(oval, -90f, 360f * shown, false, paint)
  }
}

class HybridProgressRing
private constructor(
  override val nativeState: ViewState,
  private val ring: ProgressRingView,
) : HybridProgressRingSpec(), NativeView, ViewOperations by nativeState {
  private var didSetProgress = false

  override var progress: Double = 0.0
    set(value) {
      field = value
      ring.setProgress(value.toFloat(), didSetProgress)
      didSetProgress = true
    }

  override var strokeWidth: Double = 4.0
    set(value) {
      field = value
      ring.strokeWidthPx = (value * ring.resources.displayMetrics.density).toFloat()
      ring.invalidate()
    }

  override var color: Double? = null
    set(value) {
      field = value
      ring.ringColor = value?.let { HybridVectorPath.argb(it.toLong()) }
      ring.invalidate()
    }

  init {
    nativeState.bind(this)
  }

  companion object : HybridProgressRingSpec.Companion {
    override fun constructor(): HybridProgressRing {
      val view = ProgressRingView(AndroidHost.context)
      return HybridProgressRing(ViewState(view), view)
    }
  }
}
