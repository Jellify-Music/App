package com.margelo.nitro.app.hapticpresets

import android.app.Activity
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer
import com.swmansion.pulsar.ActivityProvider
import com.swmansion.pulsar.Pulsar
import com.swmansion.pulsar.presets.PresetsWrapper
import java.lang.ref.WeakReference

object HapticPresetsActivity : NitroActivityInitializer {
  internal var current = WeakReference<NitroActivity>(null)

  override fun onCreate(activity: NitroActivity) {
    current = WeakReference(activity)
    HybridHapticPresets.attach(activity)
  }
}

private class ActivityPulsar(context: android.content.Context) : Pulsar(context) {
  override fun createPresets(): PresetsWrapper =
    PresetsWrapper(
      this,
      object : ActivityProvider() {
        override fun getCurrentActivity(): Activity? = HapticPresetsActivity.current.get()
      },
      engine,
    )
}

class HybridHapticPresets : HybridHapticPresetsSpec() {
  companion object : HybridHapticPresetsSpec.Companion {
    private var pulsar: Pulsar? = null
    private var hapticsEnabled: Boolean? = null
    private var soundEnabled: Boolean? = null

    internal fun attach(activity: Activity) {
      if (pulsar != null) return
      val created = ActivityPulsar(activity.applicationContext)
      hapticsEnabled?.let { created.enableHaptics(it) }
      soundEnabled?.let { created.enableSound(it) }
      pulsar = created
    }

    override fun play(name: String) {
      pulsar?.getPresets()?.getByName(name)?.play()
    }

    override fun enableHaptics(state: Boolean) {
      hapticsEnabled = state
      pulsar?.enableHaptics(state)
    }

    override fun enableSound(state: Boolean) {
      soundEnabled = state
      pulsar?.enableSound(state)
    }
  }
}
