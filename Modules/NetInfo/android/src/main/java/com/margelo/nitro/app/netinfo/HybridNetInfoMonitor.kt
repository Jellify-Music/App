package com.margelo.nitro.app.netinfo

import android.content.Context
import android.net.ConnectivityManager
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.AndroidHost

class HybridNetInfoMonitor : HybridNetInfoMonitorSpec() {
  private var config = ReachabilityConfig(60_000, 5_000, 15_000)
  private var tracker: ConnectivityTracker? = null

  override fun configure(
    reachabilityLongTimeout: Double,
    reachabilityShortTimeout: Double,
    reachabilityRequestTimeout: Double,
  ) {
    config = ReachabilityConfig(
      reachabilityLongTimeout.toLong(),
      reachabilityShortTimeout.toLong(),
      reachabilityRequestTimeout.toLong(),
    )
  }

  override fun start(listener: Callback<(state: NetInfoNativeState) -> Unit>) {
    tracker?.stop()
    val context = AndroidHost.context.applicationContext
    val manager = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    tracker = ConnectivityTracker(manager, config) { state -> listener(state) }.also { it.start() }
  }

  override fun stop() {
    tracker?.stop()
    tracker = null
  }

  companion object : HybridNetInfoMonitorSpec.Companion {
    override fun constructor() = HybridNetInfoMonitor()
  }
}
