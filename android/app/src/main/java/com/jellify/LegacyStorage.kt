package com.jellify

import android.content.Context
import android.util.Log
import java.io.File
import java.security.MessageDigest

const val DEFAULT_STORAGE_ID = "mmkv.default"

/** The MMKV file nitro-mmkv opens for a JS `new MMKV({ id })`. */
fun nitroStorageId(id: String): String {
  val digest = MessageDigest.getInstance("SHA-256").digest(id.toByteArray())
  return "nitro-ui-storage-" + digest.joinToString("") { "%02x".format(it) }
}

/**
 * Jellify 1.x stored everything in react-native-mmkv's `mmkv.default` file. nitro-mmkv opens the
 * same id under a hashed file name, so an upgraded install would start signed out with default
 * settings. Copies the 1.x files to the nitro-mmkv name once, before anything opens MMKV. The 1.x
 * files are kept so a reinstalled 1.x build still finds its data.
 */
object LegacyStorage {
  fun migrate(context: Context) {
    try {
      val root = File(context.filesDir, "mmkv")
      val legacy = File(root, DEFAULT_STORAGE_ID)
      val target = File(root, nitroStorageId(DEFAULT_STORAGE_ID))
      if (target.exists() || !legacy.isFile) return
      val legacyCrc = File(root, "$DEFAULT_STORAGE_ID.crc")
      val targetCrc = File(root, "${target.name}.crc")
      if (legacyCrc.isFile) copyAtomically(legacyCrc, targetCrc)
      copyAtomically(legacy, target)
    } catch (e: Throwable) {
      Log.w("Jellify", "Unable to migrate 1.x storage", e)
    }
  }

  private fun copyAtomically(source: File, destination: File) {
    val temporary = File(destination.parentFile, "${destination.name}.migrating")
    source.copyTo(temporary, overwrite = true)
    if (!temporary.renameTo(destination)) {
      temporary.delete()
      throw IllegalStateException("Could not move ${temporary.name} to ${destination.name}")
    }
  }
}
