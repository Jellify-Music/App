package com.margelo.nitro.app.netinfo

import android.content.Context
import android.net.ConnectivityManager
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.AndroidHost

class HybridNetInfoMonitor : HybridNetInfoMonitorSpec() {
  private var tracker: ConnectivityTracker? = null

  override fun start(listener: Callback<(state: NetInfoNativeState) -> Unit>) {
    tracker?.stop()
    val context = AndroidHost.context.applicationContext
    val manager = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    tracker = ConnectivityTracker(manager) { state -> listener(state) }.also { it.start() }
  }

  override fun stop() {
    tracker?.stop()
    tracker = null
  }

  companion object : HybridNetInfoMonitorSpec.Companion {
    override fun constructor() = HybridNetInfoMonitor()
  }
}
