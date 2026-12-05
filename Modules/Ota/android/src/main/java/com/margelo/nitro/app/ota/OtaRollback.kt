package com.margelo.nitro.app.ota

import org.json.JSONObject

internal const val MAX_ROLLBACKS = 3

internal fun OtaPreferences.rollBack(reason: String) {
  val currentVersion = version
  val previousPath = previousUnzippedPath
  val previousVersion = previousVersion

  if (!currentVersion.isNullOrEmpty() && !blacklistedVersions.contains(currentVersion)) {
    blacklistedVersions = blacklistedVersions + currentVersion
  }

  val count = rollbackCount + 1
  rollbackCount = count

  val hasPrevious = !previousPath.isNullOrEmpty()
  val toOriginal = !hasPrevious || count > MAX_ROLLBACKS
  appendRollbackHistory(
    JSONObject().apply {
      put("timestamp", System.currentTimeMillis())
      put("fromVersion", currentVersion ?: "unknown")
      put("toVersion", if (toOriginal) "original" else previousVersion ?: "unknown")
      put("reason", if (count > MAX_ROLLBACKS) "max_rollbacks_exceeded" else reason)
    }
  )

  if (toOriginal) {
    unzippedPath = ""
    version = ""
    rollbackCount = 0
  } else {
    unzippedPath = previousPath
    version = previousVersion ?: ""
    previousUnzippedPath = ""
    this.previousVersion = ""
  }
  pendingValidation = false
}
