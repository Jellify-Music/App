package com.margelo.nitro.app.netinfo

import java.net.HttpURLConnection
import java.net.URL

object ReachabilityProbe {
  private const val URL = "https://clients3.google.com/generate_204"

  fun run(requestTimeout: Long): Boolean {
    var connection: HttpURLConnection? = null
    return try {
      connection = (URL(URL).openConnection() as HttpURLConnection).apply {
        requestMethod = "HEAD"
        connectTimeout = requestTimeout.toInt()
        readTimeout = requestTimeout.toInt()
        instanceFollowRedirects = false
        useCaches = false
      }
      connection.responseCode == 204
    } catch (e: Exception) {
      false
    } finally {
      connection?.disconnect()
    }
  }
}
