package com.margelo.nitro.app.vectorgraphics

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.NitroViewGroup
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState
import kotlin.math.min
import kotlin.math.roundToInt

private class VectorPathView(context: Context) : NitroViewGroup(context) {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
  private var path = Path()
  var viewBoxWidth = 1f
  var viewBoxHeight = 1f
  var fillColor: Int? = null

  init {
    setWillNotDraw(false)
  }

  fun setCommands(commands: DoubleArray) {
    val next = Path().apply { fillType = Path.FillType.WINDING }
    var i = 0
    while (i < commands.size) {
      when (commands[i].toInt()) {
        0 -> {
          next.moveTo(commands[i + 1].toFloat(), commands[i + 2].toFloat())
          i += 3
        }
        1 -> {
          next.lineTo(commands[i + 1].toFloat(), commands[i + 2].toFloat())
          i += 3
        }
        2 -> {
          next.cubicTo(
            commands[i + 1].toFloat(),
            commands[i + 2].toFloat(),
            commands[i + 3].toFloat(),
            commands[i + 4].toFloat(),
            commands[i + 5].toFloat(),
            commands[i + 6].toFloat(),
          )
          i += 7
        }
        else -> {
          next.close()
          i += 1
        }
      }
    }
    path = next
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
    val color = fillColor ?: return
    if (viewBoxWidth <= 0f || viewBoxHeight <= 0f) return
    val scale = min(width / viewBoxWidth, height / viewBoxHeight)
    paint.color = color
    canvas.save()
    canvas.translate((width - viewBoxWidth * scale) / 2f, (height - viewBoxHeight * scale) / 2f)
    canvas.scale(scale, scale)
    canvas.drawPath(path, paint)
    canvas.restore()
  }
}

class HybridVectorPath
private constructor(
  override val nativeState: ViewState,
  private val vector: VectorPathView,
) : HybridVectorPathSpec(), NativeView, ViewOperations by nativeState {
  override var commands: DoubleArray = DoubleArray(0)
    set(value) {
      field = value
      vector.setCommands(value)
      vector.invalidate()
    }

  override var viewBoxWidth: Double = 1.0
    set(value) {
      field = value
      vector.viewBoxWidth = value.toFloat()
      vector.invalidate()
    }

  override var viewBoxHeight: Double = 1.0
    set(value) {
      field = value
      vector.viewBoxHeight = value.toFloat()
      vector.invalidate()
    }

  override var fill: Double? = null
    set(value) {
      field = value
      vector.fillColor = value?.let { argb(it.toLong()) }
      vector.invalidate()
    }

  init {
    nativeState.bind(this)
  }

  companion object : HybridVectorPathSpec.Companion {
    override fun constructor(): HybridVectorPath {
      val view = VectorPathView(AndroidHost.context)
      return HybridVectorPath(ViewState(view), view)
    }

    internal fun argb(rgba: Long): Int =
      Color.argb(
        (rgba and 0xff).toInt(),
        ((rgba shr 24) and 0xff).toInt(),
        ((rgba shr 16) and 0xff).toInt(),
        ((rgba shr 8) and 0xff).toInt(),
      )
  }
}
