package com.margelo.nitro.app.alert

import android.content.Context
import android.text.TextUtils
import android.util.TypedValue
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.core.view.ViewCompat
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
    val context = AppCompatAlertContext(AndroidHost.activity)
    val builder = AlertDialog.Builder(context)
    builder.setCustomTitle(accessibleTitle(context, title))
    builder.setMessage(message)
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

  private fun accessibleTitle(context: Context, text: String): View {
    val metrics = context.resources.displayMetrics
    val padding = TypedValue()
    context.theme.resolveAttribute(android.R.attr.dialogPreferredPadding, padding, true)
    val horizontal = TypedValue.complexToDimensionPixelSize(padding.data, metrics)
    val top = (18 * metrics.density + 0.5f).toInt()
    val container = LinearLayout(context)
    container.orientation = LinearLayout.HORIZONTAL
    container.gravity = Gravity.CENTER_VERTICAL or Gravity.START
    container.setPaddingRelative(horizontal, top, horizontal, 0)
    val label = DialogTitle(context)
    label.ellipsize = TextUtils.TruncateAt.END
    label.isSingleLine = true
    label.textAlignment = View.TEXT_ALIGNMENT_VIEW_START
    label.text = text
    label.isFocusable = true
    ViewCompat.setAccessibilityHeading(label, true)
    container.addView(
      label,
      LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      ),
    )
    return container
  }

  private class AppCompatAlertContext(base: Context) :
    ContextThemeWrapper(
      base,
      base.resources.newTheme().apply {
        applyStyle(androidx.appcompat.R.style.Theme_AppCompat_DayNight_NoActionBar, true)
      },
    ) {
    private val inflater = LayoutInflater.from(base.applicationContext).cloneInContext(this)

    override fun getSystemService(name: String): Any? =
      if (name == Context.LAYOUT_INFLATER_SERVICE) inflater else super.getSystemService(name)
  }

  private class DialogTitle(context: Context) :
    TextView(context, null, android.R.attr.windowTitleStyle) {
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
      super.onMeasure(widthMeasureSpec, heightMeasureSpec)
      val layout = layout ?: return
      val lines = layout.lineCount
      if (lines > 0 && layout.getEllipsisCount(lines - 1) > 0) {
        isSingleLine = false
        maxLines = 2
        super.onMeasure(widthMeasureSpec, heightMeasureSpec)
      }
    }
  }

  companion object : HybridAlertDialogSpec.Companion {
    override fun constructor() = HybridAlertDialog()
  }
}
