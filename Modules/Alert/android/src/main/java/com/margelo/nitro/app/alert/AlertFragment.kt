package com.margelo.nitro.app.alert

import android.annotation.SuppressLint
import android.app.Dialog
import android.content.Context
import android.content.DialogInterface
import android.os.Bundle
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
import androidx.fragment.app.DialogFragment

@SuppressLint("ValidFragment")
internal class AlertFragment(
  private val listener: HybridAlertDialog.AlertFragmentListener?,
  arguments: Bundle,
  private val onRecreate: (AlertFragment) -> Unit,
) : DialogFragment(), DialogInterface.OnClickListener {
  init {
    setArguments(arguments)
  }

  override fun onCreateDialog(savedInstanceState: Bundle?): Dialog =
    createDialog(requireActivity(), requireArguments(), this)

  override fun onClick(dialog: DialogInterface, which: Int) {
    listener?.onClick(dialog, which)
  }

  override fun onDismiss(dialog: DialogInterface) {
    super.onDismiss(dialog)
    listener?.onDismiss(dialog)
  }

  override fun onDestroy() {
    super.onDestroy()
    if (isRemoving || activity?.isChangingConfigurations != true) return
    val restored = AlertFragment(null, requireArguments(), onRecreate)
    restored.isCancelable = isCancelable
    onRecreate(restored)
  }

  companion object {
    const val ARG_TITLE = "title"
    const val ARG_MESSAGE = "message"
    const val ARG_BUTTON_POSITIVE = "button_positive"
    const val ARG_BUTTON_NEGATIVE = "button_negative"
    const val ARG_BUTTON_NEUTRAL = "button_neutral"

    private fun createDialog(
      activityContext: Context,
      arguments: Bundle,
      fragment: DialogInterface.OnClickListener,
    ): Dialog {
      val context = AppCompatAlertContext(activityContext)
      val builder = AlertDialog.Builder(context)
      builder.setCustomTitle(accessibleTitle(context, arguments.getString(ARG_TITLE).orEmpty()))
      if (arguments.containsKey(ARG_BUTTON_POSITIVE)) {
        builder.setPositiveButton(arguments.getString(ARG_BUTTON_POSITIVE), fragment)
      }
      if (arguments.containsKey(ARG_BUTTON_NEGATIVE)) {
        builder.setNegativeButton(arguments.getString(ARG_BUTTON_NEGATIVE), fragment)
      }
      if (arguments.containsKey(ARG_BUTTON_NEUTRAL)) {
        builder.setNeutralButton(arguments.getString(ARG_BUTTON_NEUTRAL), fragment)
      }
      builder.setMessage(arguments.getString(ARG_MESSAGE))
      return builder.create()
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
}
