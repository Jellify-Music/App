package com.margelo.nitro.app.appicon

import android.app.Activity
import android.app.Application
import android.content.ComponentName
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.os.Bundle
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost

class HybridAppIcon : HybridAppIconSpec() {
  override fun getActiveIcon(): Promise<String> = Promise.parallel { activeIcon() }

  override fun setIcon(name: String): Promise<Unit> = Promise.parallel { select(name) }

  companion object : HybridAppIconSpec.Companion {
    private const val DEFAULT_NAME = "Default"
    private const val ALIAS_BASE_NAME = "MainActivity"

    private var pending: String? = null
    private var callbacks: Application.ActivityLifecycleCallbacks? = null

    override fun constructor() = HybridAppIcon()

    private val context get() = AndroidHost.context.applicationContext
    private val packageName get() = context.packageName
    private val packageManager get() = context.packageManager

    @Suppress("DEPRECATION")
    private fun aliases(): List<ActivityInfo> =
      packageManager
        .getPackageInfo(
          packageName,
          PackageManager.GET_ACTIVITIES or PackageManager.GET_DISABLED_COMPONENTS,
        )
        .activities
        .orEmpty()
        .filter { it.targetActivity != null && it.name.startsWith("$packageName.$ALIAS_BASE_NAME") }

    private fun nameOf(alias: ActivityInfo) = alias.name.removePrefix("$packageName.$ALIAS_BASE_NAME")

    private fun isEnabled(alias: ActivityInfo): Boolean =
      when (packageManager.getComponentEnabledSetting(ComponentName(packageName, alias.name))) {
        PackageManager.COMPONENT_ENABLED_STATE_ENABLED -> true
        PackageManager.COMPONENT_ENABLED_STATE_DEFAULT -> alias.enabled
        else -> false
      }

    private fun setEnabled(alias: ActivityInfo, enabled: Boolean) {
      packageManager.setComponentEnabledSetting(
        ComponentName(packageName, alias.name),
        if (enabled) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
        PackageManager.DONT_KILL_APP,
      )
    }

    @Synchronized
    private fun activeIcon(): String =
      pending ?: aliases().firstOrNull { isEnabled(it) }?.let { nameOf(it) } ?: DEFAULT_NAME

    @Synchronized
    private fun select(name: String) {
      if (aliases().none { nameOf(it) == name }) throw IllegalArgumentException("Unknown app icon: $name")
      if (name == activeIcon()) throw IllegalStateException("This icon is the current active icon. $name")
      pending = name
      registerFlushOnChange()
    }

    @Synchronized
    private fun flush() {
      val target = pending ?: return
      val all = aliases()
      all.filter { nameOf(it) == target }.forEach { setEnabled(it, true) }
      all.filter { nameOf(it) != target && isEnabled(it) }.forEach { setEnabled(it, false) }
      pending = null
      callbacks?.let { (context as Application).unregisterActivityLifecycleCallbacks(it) }
      callbacks = null
    }

    private fun registerFlushOnChange() {
      if (callbacks != null) return
      val created =
        object : Application.ActivityLifecycleCallbacks {
          override fun onActivityStopped(activity: Activity) = flush()
          override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}
          override fun onActivityStarted(activity: Activity) {}
          override fun onActivityResumed(activity: Activity) {}
          override fun onActivityPaused(activity: Activity) {}
          override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
          override fun onActivityDestroyed(activity: Activity) = flush()
        }
      (context as Application).registerActivityLifecycleCallbacks(created)
      callbacks = created
    }
  }
}
