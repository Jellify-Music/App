package com.margelo.nitro.app.netinfo

import android.net.ConnectivityManager
import android.net.LinkProperties
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkInfo
import android.os.Build
import android.os.Handler
import android.os.Looper

class ConnectivityTracker(
  private val manager: ConnectivityManager,
  private val onState: (NetInfoNativeState) -> Unit,
) {
  private val handler = Handler(Looper.getMainLooper())
  private var network: Network? = null
  private var capabilities: NetworkCapabilities? = null
  private var last: NetInfoNativeState? = null
  @Volatile private var stopped = false

  private val callback = object : ConnectivityManager.NetworkCallback() {
    override fun onAvailable(network: Network) {
      this@ConnectivityTracker.network = network
      updateAfter(DELAY_MS)
    }

    override fun onLosing(network: Network, maxMsToLive: Int) {
      this@ConnectivityTracker.network = network
      update()
    }

    override fun onLost(network: Network) {
      this@ConnectivityTracker.network = null
      capabilities = null
      update()
    }

    override fun onUnavailable() {
      network = null
      capabilities = null
      update()
    }

    override fun onCapabilitiesChanged(network: Network, networkCapabilities: NetworkCapabilities) {
      this@ConnectivityTracker.network = network
      capabilities = networkCapabilities
      update()
    }

    override fun onLinkPropertiesChanged(network: Network, linkProperties: LinkProperties) {
      if (this@ConnectivityTracker.network != null) this@ConnectivityTracker.network = network
      updateAfter(DELAY_MS)
    }
  }

  fun start() {
    handler.post {
      network = manager.activeNetwork
      updateAfter(0)
      manager.registerDefaultNetworkCallback(callback, handler)
    }
  }

  fun stop() {
    stopped = true
    handler.post {
      handler.removeCallbacksAndMessages(null)
      manager.unregisterNetworkCallback(callback)
    }
  }

  private fun updateAfter(delay: Long) {
    handler.postDelayed({
      capabilities = network?.let(manager::getNetworkCapabilities)
      update()
    }, delay)
  }

  private fun update() {
    if (stopped) return
    val capabilities = capabilities
    val type = capabilities?.let(::typeOf) ?: NetInfoStateType.NONE
    val state = NetInfoNativeState(
      type,
      type != NetInfoStateType.NONE && type != NetInfoStateType.UNKNOWN,
      capabilities != null && isInternetReachable(capabilities),
    )
    if (state == last) return
    last = state
    onState(state)
  }

  private fun typeOf(capabilities: NetworkCapabilities) = when {
    capabilities.hasTransport(NetworkCapabilities.TRANSPORT_BLUETOOTH) -> NetInfoStateType.BLUETOOTH
    capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> NetInfoStateType.CELLULAR
    capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> NetInfoStateType.ETHERNET
    capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> NetInfoStateType.WIFI
    capabilities.hasTransport(NetworkCapabilities.TRANSPORT_VPN) -> NetInfoStateType.VPN
    else -> NetInfoStateType.UNKNOWN
  }

  private fun isInternetReachable(capabilities: NetworkCapabilities): Boolean {
    val reachable = capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
      capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) &&
      !isSuspended(capabilities)
    return if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) {
      reachable && capabilities.linkDownstreamBandwidthKbps != 0
    } else {
      reachable
    }
  }

  @Suppress("DEPRECATION")
  private fun isSuspended(capabilities: NetworkCapabilities): Boolean {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      return !capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_SUSPENDED)
    }
    val info = network?.let(manager::getNetworkInfo) ?: return false
    return info.detailedState != NetworkInfo.DetailedState.CONNECTED
  }

  private companion object {
    const val DELAY_MS = 250L
  }
}
