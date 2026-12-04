package com.margelo.nitro.app.alert

import android.view.ContextThemeWrapper
import androidx.appcompat.app.AlertDialog
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.AndroidHost

class HybridAlertDialog : HybridAlertDialogSpec() {
  private var dialog: AlertDialog? = null
  private var actions: List<() -> Unit> = emptyList()

  override fun show(
    title: String,
    message: String,
    buttons: Array<AlertDialogButton>,
    cancelable: Boolean,
    onAction: Callback<(index: Double) -> Unit>,
    onDismiss: Callback<() -> Unit>,
  ) {
    val context = ContextThemeWrapper(
      AndroidHost.activity,
      androidx.appcompat.R.style.Theme_AppCompat_DayNight_NoActionBar,
    )
    val builder = AlertDialog.Builder(context)
    if (title.isNotEmpty()) builder.setTitle(title)
    if (message.isNotEmpty()) builder.setMessage(message)
    builder.setCancelable(cancelable)

    val shown = buttons.take(3)
    var consumed = false
    val handlers = shown.mapIndexed { index, _ ->
      {
        consumed = true
        onAction(index.toDouble())
      }
    }
    actions = handlers
    val positive = shown.lastIndex
    val negative = positive - 1
    val neutral = positive - 2
    if (neutral >= 0) {
      builder.setNeutralButton(shown[neutral].text) { _, _ -> handlers[neutral]() }
    }
    if (negative >= 0) {
      builder.setNegativeButton(shown[negative].text) { _, _ -> handlers[negative]() }
    }
    if (positive >= 0) {
      val text = shown[positive].text.ifEmpty { "OK" }
      builder.setPositiveButton(text) { _, _ -> handlers[positive]() }
    }
    builder.setOnDismissListener {
      dialog = null
      if (!consumed) onDismiss()
    }
    dialog = builder.show()
  }

  override fun isPresented(): Boolean = dialog?.isShowing == true

  override fun pressButton(index: Double) {
    val shown = actions.size
    val position = index.toInt()
    if (position < 0 || position >= shown) return
    val which = when (shown - 1 - position) {
      0 -> androidx.appcompat.app.AlertDialog.BUTTON_POSITIVE
      1 -> androidx.appcompat.app.AlertDialog.BUTTON_NEGATIVE
      else -> androidx.appcompat.app.AlertDialog.BUTTON_NEUTRAL
    }
    dialog?.getButton(which)?.performClick()
  }

  companion object : HybridAlertDialogSpec.Companion {
    override fun constructor() = HybridAlertDialog()
  }
}
