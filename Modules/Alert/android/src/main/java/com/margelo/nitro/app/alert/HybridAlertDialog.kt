package com.margelo.nitro.app.alert

import android.content.DialogInterface
import android.os.Bundle
import android.util.Log
import androidx.appcompat.app.AlertDialog
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.LifecycleOwner
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost

class HybridAlertDialog : HybridAlertDialogSpec(), ActivityAttachment {
  private var pending: AlertFragment? = null
  private val resume =
    object : LifecycleEventObserver {
      override fun onStateChanged(source: LifecycleOwner, event: Lifecycle.Event) {
        if (event != Lifecycle.Event.ON_RESUME) return
        source.lifecycle.removeObserver(this)
        showPending(source as FragmentActivity)
      }
    }

  init {
    AndroidHost.register(this)
  }

  override fun onActivityAttached(activity: FragmentActivity) {
    if (pending != null) activity.lifecycle.addObserver(resume)
  }

  override fun onActivityDetached() {}

  override fun show(
    title: String,
    message: String,
    buttons: Array<AlertDialogButton>,
    cancelable: Boolean,
    onAction: Callback<(index: Double) -> Unit>,
    onDismiss: Callback<() -> Unit>,
  ) {
    val activity = runCatching { AndroidHost.activity }.getOrNull()
    if (activity == null) {
      Log.w("Alert", "Tried to show an alert while not attached to an Activity")
      return
    }
    if (!isInForeground(activity) || activity.supportFragmentManager.isStateSaved) return
    val shown = buttons.take(3)
    val arguments = Bundle()
    arguments.putString(AlertFragment.ARG_TITLE, title)
    arguments.putString(AlertFragment.ARG_MESSAGE, message)
    val positive = shown.lastIndex
    if (positive >= 0) {
      arguments.putString(AlertFragment.ARG_BUTTON_POSITIVE, shown[positive].text.ifEmpty { "OK" })
    }
    if (positive >= 1) {
      arguments.putString(AlertFragment.ARG_BUTTON_NEGATIVE, shown[positive - 1].text)
    }
    if (positive >= 2) {
      arguments.putString(AlertFragment.ARG_BUTTON_NEUTRAL, shown[positive - 2].text)
    }
    val fragment = AlertFragment(AlertFragmentListener(shown.size, onAction, onDismiss), arguments, ::hold)
    fragment.isCancelable = cancelable
    dismissExisting(activity)
    fragment.show(activity.supportFragmentManager, FRAGMENT_TAG)
  }

  override fun isPresented(): Boolean = current()?.dialog?.isShowing == true

  override fun pressButton(index: Double) {
    val fragment = current() ?: return
    val arguments = fragment.requireArguments()
    val shown = BUTTON_KEYS.count { arguments.containsKey(it) }
    val position = index.toInt()
    if (position < 0 || position >= shown) return
    val which =
      when (shown - 1 - position) {
        0 -> AlertDialog.BUTTON_POSITIVE
        1 -> AlertDialog.BUTTON_NEGATIVE
        else -> AlertDialog.BUTTON_NEUTRAL
      }
    (fragment.dialog as? AlertDialog)?.getButton(which)?.performClick()
  }

  private fun current(): AlertFragment? =
    runCatching { AndroidHost.activity }
      .getOrNull()
      ?.supportFragmentManager
      ?.findFragmentByTag(FRAGMENT_TAG) as? AlertFragment

  private fun hold(fragment: AlertFragment) {
    if (pending == null) pending = fragment
  }

  private fun showPending(activity: FragmentActivity) {
    val fragment = pending ?: return
    pending = null
    dismissExisting(activity)
    fragment.show(activity.supportFragmentManager, FRAGMENT_TAG)
  }

  private fun dismissExisting(activity: FragmentActivity) {
    if (!isInForeground(activity)) return
    val old = activity.supportFragmentManager.findFragmentByTag(FRAGMENT_TAG) as? AlertFragment
    if (old?.isResumed == true) old.dismiss()
  }

  private fun isInForeground(activity: FragmentActivity) =
    activity.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)

  internal class AlertFragmentListener(
    private val buttons: Int,
    private val action: Callback<(index: Double) -> Unit>,
    private val dismiss: Callback<() -> Unit>,
  ) : DialogInterface.OnClickListener, DialogInterface.OnDismissListener {
    private var callbackConsumed = false

    override fun onClick(dialog: DialogInterface, which: Int) {
      if (callbackConsumed) return
      callbackConsumed = true
      val index =
        when (which) {
          DialogInterface.BUTTON_POSITIVE -> buttons - 1
          DialogInterface.BUTTON_NEGATIVE -> buttons - 2
          else -> buttons - 3
        }
      action(index.toDouble())
    }

    override fun onDismiss(dialog: DialogInterface?) {
      if (callbackConsumed) return
      callbackConsumed = true
      dismiss()
    }
  }

  companion object : HybridAlertDialogSpec.Companion {
    private const val FRAGMENT_TAG = "com.margelo.nitro.app.alert.AlertDialog"
    private val BUTTON_KEYS =
      listOf(
        AlertFragment.ARG_BUTTON_POSITIVE,
        AlertFragment.ARG_BUTTON_NEGATIVE,
        AlertFragment.ARG_BUTTON_NEUTRAL,
      )

    override fun constructor() = HybridAlertDialog()
  }
}
