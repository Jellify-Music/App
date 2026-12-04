package com.margelo.nitro.app.spinner

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.widget.ProgressBar
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.NitroViewGroup
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState
import kotlin.math.roundToInt

private class SpinnerView(context: Context) : NitroViewGroup(context) {
  val progress = ProgressBar(context).apply { isIndeterminate = true }

  init {
    addView(progress)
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
    progress.measure(
      MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
      MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY),
    )
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    progress.layout(0, 0, r - l, b - t)
  }
}

class HybridSpinner
private constructor(
  override val nativeState: ViewState,
  private val spinner: SpinnerView,
) : HybridSpinnerSpec(), NativeView, ViewOperations by nativeState {
  override var size: SpinnerSize = SpinnerSize.SMALL

  override var color: Double? = null
    set(value) {
      field = value
      spinner.progress.indeterminateTintList = value?.let { ColorStateList.valueOf(argb(it.toLong())) }
    }

  init {
    nativeState.bind(this)
  }

  companion object : HybridSpinnerSpec.Companion {
    override fun constructor(): HybridSpinner {
      val view = SpinnerView(AndroidHost.context)
      return HybridSpinner(ViewState(view), view)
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
