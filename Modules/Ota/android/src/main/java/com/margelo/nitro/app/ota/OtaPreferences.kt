package com.margelo.nitro.app.ota

import android.content.Context
import android.content.SharedPreferences
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

internal class OtaPreferences private constructor(
  private val preferences: SharedPreferences,
  versionCode: Long,
) {
  private val unzippedPathKey = "ota_unzipped_path_$versionCode"
  private val versionKey = "ota_version_$versionCode"
  private val bundleNameKey = "ota_bundle_name_$versionCode"
  private val previousUnzippedPathKey = "ota_previous_unzipped_path_$versionCode"
  private val previousVersionKey = "ota_previous_version_$versionCode"
  private val rollbackCountKey = "ota_rollback_count_$versionCode"
  private val blacklistedVersionsKey = "ota_blacklisted_versions_$versionCode"
  private val rollbackHistoryKey = "ota_rollback_history_$versionCode"
  private val pendingValidationKey = "ota_pending_validation_$versionCode"
  private val notifiedRollbackCountKey = "ota_notified_rollback_count_$versionCode"

  var unzippedPath: String?
    get() = preferences.getString(unzippedPathKey, null)
    set(value) = putString(unzippedPathKey, value)

  var version: String?
    get() = preferences.getString(versionKey, null)
    set(value) = putString(versionKey, value)

  var bundleName: String?
    get() = preferences.getString(bundleNameKey, null)
    set(value) = putString(bundleNameKey, value)

  var previousUnzippedPath: String?
    get() = preferences.getString(previousUnzippedPathKey, null)
    set(value) = putString(previousUnzippedPathKey, value)

  var previousVersion: String?
    get() = preferences.getString(previousVersionKey, null)
    set(value) = putString(previousVersionKey, value)

  var rollbackCount: Int
    get() = preferences.getInt(rollbackCountKey, 0)
    set(value) {
      preferences.edit().putInt(rollbackCountKey, value).commit()
    }

  var pendingValidation: Boolean
    get() = preferences.getBoolean(pendingValidationKey, false)
    set(value) {
      preferences.edit().putBoolean(pendingValidationKey, value).commit()
    }

  var notifiedRollbackCount: Int
    get() = preferences.getInt(notifiedRollbackCountKey, 0)
    set(value) {
      preferences.edit().putInt(notifiedRollbackCountKey, value).commit()
    }

  val blacklistedVersionsJson: String
    get() = preferences.getString(blacklistedVersionsKey, "[]") ?: "[]"

  val rollbackHistoryJson: String
    get() = preferences.getString(rollbackHistoryKey, "[]") ?: "[]"

  var blacklistedVersions: List<String>
    get() =
      try {
        val array = JSONArray(blacklistedVersionsJson)
        (0 until array.length()).map { array.getString(it) }
      } catch (_: Exception) {
        emptyList()
      }
    set(value) {
      preferences.edit().putString(blacklistedVersionsKey, JSONArray(value).toString()).commit()
    }

  var rollbackHistory: JSONArray
    get() =
      try {
        JSONArray(rollbackHistoryJson)
      } catch (_: Exception) {
        JSONArray()
      }
    set(value) {
      preferences.edit().putString(rollbackHistoryKey, value.toString()).commit()
    }

  fun appendRollbackHistory(record: JSONObject) {
    rollbackHistory = rollbackHistory.put(record)
  }

  private fun putString(key: String, value: String?) {
    preferences.edit().putString(key, value).commit()
  }

  companion object {
    fun create(context: Context): OtaPreferences {
      val preferences = context.getSharedPreferences("NitroOtaPrefs", Context.MODE_PRIVATE)
      return OtaPreferences(preferences, appVersionCode(context))
    }

    fun appVersionName(context: Context): String =
      context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: "unknown"

    private fun appVersionCode(context: Context): Long {
      val info = context.packageManager.getPackageInfo(context.packageName, 0)
      return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) info.longVersionCode
      else @Suppress("DEPRECATION") info.versionCode.toLong()
    }
  }
}
