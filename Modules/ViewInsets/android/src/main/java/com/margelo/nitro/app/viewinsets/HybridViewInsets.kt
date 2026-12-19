package com.margelo.nitro.app.viewinsets

import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.ViewState

class HybridViewInsets : HybridViewInsetsSpec() {
  override fun getTextInsets(testID: String): DoubleArray {
    val view = find(AndroidHost.activity.window.decorView, testID) ?: return DoubleArray(0)
    return doubleArrayOf(
      view.paddingLeft.toDouble(),
      view.paddingTop.toDouble(),
      view.paddingRight.toDouble(),
      view.paddingBottom.toDouble(),
    )
  }

  private fun find(view: View, testID: String): TextView? {
    if (view is TextView && (view.tag as? ViewState)?.testID == testID) return view
    if (view !is ViewGroup) return null
    for (index in 0 until view.childCount) {
      find(view.getChildAt(index), testID)?.let { return it }
    }
    return null
  }

  companion object : HybridViewInsetsSpec.Companion {
    override fun constructor() = HybridViewInsets()
  }
}
