package com.margelo.nitro.app.netinfo

data class ReachabilityConfig(
  val longTimeout: Long,
  val shortTimeout: Long,
  val requestTimeout: Long,
)
