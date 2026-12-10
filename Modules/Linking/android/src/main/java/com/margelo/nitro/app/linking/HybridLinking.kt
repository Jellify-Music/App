package com.margelo.nitro.app.linking

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost

class HybridLinking : HybridLinkingSpec() {
  companion object : HybridLinkingSpec.Companion {
    override fun openURL(url: String): Promise<Unit> {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url).normalizeScheme())
      // The application context has no task of its own to open the other app in.
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      return try {
        AndroidHost.context.applicationContext.startActivity(intent)
        Promise.resolved(Unit)
      } catch (error: ActivityNotFoundException) {
        Promise.rejected(IllegalArgumentException("No app could open $url.", error))
      }
    }
  }
}
