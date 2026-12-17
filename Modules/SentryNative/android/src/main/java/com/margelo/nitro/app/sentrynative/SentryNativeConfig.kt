package com.margelo.nitro.app.sentrynative

import io.sentry.SentryEvent
import io.sentry.android.core.SentryAndroidOptions
import io.sentry.protocol.SdkVersion

object SentryNativeConfig {
  private const val NATIVE_SDK_NAME = "sentry.native.android.react-native"
  private const val ANDROID_SDK_NAME = "sentry.java.android.react-native"
  private const val REACT_NATIVE_SDK_PACKAGE_NAME = "npm:@sentry/react-native"
  private const val REACT_NATIVE_SDK_PACKAGE_VERSION = "8.37.0"

  fun apply(options: SentryAndroidOptions) {
    val sdkVersion = options.sdkVersion ?: SdkVersion(ANDROID_SDK_NAME, "0.0.0")
    sdkVersion.name = ANDROID_SDK_NAME
    sdkVersion.addPackage(REACT_NATIVE_SDK_PACKAGE_NAME, REACT_NATIVE_SDK_PACKAGE_VERSION)
    options.sdkVersion = sdkVersion
    options.setNativeSdkName(NATIVE_SDK_NAME)
    options.sentryClientName = "${sdkVersion.name}/${sdkVersion.version}"
    options.tracesSampleRate = null
    options.tracesSampler = null

    options.setBeforeSend { event, _ ->
      tagOrigin(event)
      event
    }
  }

  internal fun tagOrigin(event: SentryEvent) {
    val environment =
      when (event.sdk?.name) {
        NATIVE_SDK_NAME -> "native"
        ANDROID_SDK_NAME -> "java"
        else -> return
      }
    event.setTag("event.origin", "android")
    event.setTag("event.environment", environment)
  }
}
