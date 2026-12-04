package com.margelo.nitro.app.netinfo

import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit

class ConnectivityTracker(
  private val manager: ConnectivityManager,
  private val config: ReachabilityConfig,
  private val onState: (NetInfoNativeState) -> Unit,
) {
  private val owner = Executors.newSingleThreadScheduledExecutor()
  private val prober = Executors.newCachedThreadPool()
  private var type = NetInfoStateType.NONE
  private var reachable: Boolean? = false
  private var generation = 0
  private var pending: ScheduledFuture<*>? = null
  private var last: NetInfoNativeState? = null
  private var stopped = false

  private val callback = object : ConnectivityManager.NetworkCallback() {
    override fun onAvailable(network: Network) = post { refresh() }
    override fun onCapabilitiesChanged(network: Network, capabilities: NetworkCapabilities) = post { refresh() }
    override fun onLost(network: Network) = post { refresh() }
  }

  fun start() {
    manager.registerDefaultNetworkCallback(callback)
    post { refresh() }
  }

  fun stop() {
    manager.unregisterNetworkCallback(callback)
    owner.execute {
      stopped = true
      generation++
      pending?.cancel(false)
    }
    owner.shutdown()
    prober.shutdown()
  }

  private fun post(block: () -> Unit) {
    if (!owner.isShutdown) owner.execute { if (!stopped) block() }
  }

  private fun refresh() {
    val newType = currentType()
    val wasConnected = isConnected(type)
    val changed = newType != type
    type = newType
    if (!isConnected(newType)) {
      cancelProbe()
      reachable = false
    } else if (changed || !wasConnected) {
      cancelProbe()
      reachable = null
      scheduleProbe(0)
    }
    emit()
  }

  private fun currentType(): NetInfoStateType {
    val network = manager.activeNetwork ?: return NetInfoStateType.NONE
    val capabilities = manager.getNetworkCapabilities(network) ?: return NetInfoStateType.NONE
    return when {
      capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> NetInfoStateType.CELLULAR
      capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> NetInfoStateType.WIFI
      capabilities.hasTransport(NetworkCapabilities.TRANSPORT_BLUETOOTH) -> NetInfoStateType.BLUETOOTH
      capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> NetInfoStateType.ETHERNET
      capabilities.hasTransport(NetworkCapabilities.TRANSPORT_VPN) -> NetInfoStateType.VPN
      else -> NetInfoStateType.OTHER
    }
  }

  private fun isConnected(type: NetInfoStateType) =
    type != NetInfoStateType.NONE && type != NetInfoStateType.UNKNOWN

  private fun cancelProbe() {
    generation++
    pending?.cancel(false)
    pending = null
  }

  private fun scheduleProbe(delay: Long) {
    val current = generation
    pending = owner.schedule({
      if (stopped || current != generation) return@schedule
      prober.execute {
        val result = ReachabilityProbe.run(config.requestTimeout)
        post {
          if (current != generation) return@post
          reachable = result
          emit()
          scheduleProbe(if (result) config.longTimeout else config.shortTimeout)
        }
      }
    }, delay, TimeUnit.MILLISECONDS)
  }

  private fun emit() {
    val state = NetInfoNativeState(type, isConnected(type), reachable)
    if (state == last) return
    last = state
    onState(state)
  }
}
