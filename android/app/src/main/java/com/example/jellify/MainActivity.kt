package com.example.jellify

import com.margelo.nitro.app.ota.OtaBundle
import com.margelo.nitroui.runtime.NitroActivity
import java.io.File

class MainActivity : NitroActivity() {
  override val bundleFile: File?
    get() = OtaBundle.storedBundleFile(this)
}
