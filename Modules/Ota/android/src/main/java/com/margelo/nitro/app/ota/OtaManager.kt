package com.margelo.nitro.app.ota

import android.content.Context
import android.util.Log
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.ZipInputStream
import org.json.JSONObject

private const val TAG = "NitroOta"
private const val BUNDLE_NAME = "main.js"
private const val DIRECTORY_PREFIX = "ota_unzipped_"

internal class OtaManager(private val context: Context) {
  private val preferences = OtaPreferences.create(context)

  val storedVersion: String?
    get() = preferences.version

  val storedPath: String?
    get() = preferences.unzippedPath

  val blacklistedVersionsJson: String
    get() = preferences.blacklistedVersionsJson

  val rollbackHistoryJson: String
    get() = preferences.rollbackHistoryJson

  var notifiedRollbackCount: Int
    get() = preferences.notifiedRollbackCount
    set(value) {
      preferences.notifiedRollbackCount = value
    }

  val rollbackHistoryLength: Int
    get() = preferences.rollbackHistory.length()

  fun checkForUpdates(versionCheckUrl: String): Boolean {
    val remoteVersion = parseVersion(downloadText(versionCheckUrl).trim())
    if (preferences.blacklistedVersions.contains(remoteVersion)) return false
    return preferences.version != remoteVersion
  }

  fun downloadAndUnzip(
    downloadUrl: String,
    onProgress: ((Long, Long) -> Unit)?,
    bundleFilePath: String?,
  ): String {
    val zipFile = File.createTempFile("ota_update", ".zip", context.filesDir)
    val unzipDir = File(context.filesDir, "$DIRECTORY_PREFIX${System.currentTimeMillis()}")
    var committed = false
    try {
      downloadFile(downloadUrl, zipFile, onProgress)
      unzipDir.mkdirs()
      unzip(zipFile, unzipDir)

      val bundleFile: File
      val contentFolder: File
      if (!bundleFilePath.isNullOrEmpty()) {
        bundleFile = File(unzipDir, bundleFilePath)
        contentFolder = bundleFile.parentFile ?: unzipDir
      } else {
        contentFolder = findContentFolder(unzipDir)
        bundleFile = File(contentFolder, BUNDLE_NAME)
      }
      applyPatchIfPresent(bundleFile)
      if (!bundleFile.isFile) throw IOException("The update contains no ${bundleFile.name}")
      if (!canonical(bundleFile).startsWith(canonical(unzipDir))) {
        throw SecurityException("Bundle path is outside of the update")
      }

      val version = readVersion(contentFolder)
      val installed = preferences.unzippedPath?.takeIf { it.isNotEmpty() }?.let(::File)
      if (version != null && version == preferences.version && installed?.isFile == true) {
        // A stale manifest offered the installed version again: keep it, and the rollback target
        return installed.parentFile?.absolutePath ?: installed.absolutePath
      }
      commit(bundleFile, version)
      committed = true
      cleanupOldDirectories()
      return contentFolder.absolutePath
    } finally {
      zipFile.delete()
      if (!committed) unzipDir.deleteRecursively()
    }
  }

  fun rollBack(reason: String) = preferences.rollBack(reason)

  fun confirm() {
    preferences.pendingValidation = false
  }

  fun markCurrentBundleAsBad(reason: String) {
    preferences.rollBack("manual")
    val history = preferences.rollbackHistory
    if (history.length() > 0) {
      history.getJSONObject(history.length() - 1).put("reason", reason)
      preferences.rollbackHistory = history
    }
  }

  private fun commit(bundleFile: File, version: String?) {
    val currentPath = preferences.unzippedPath
    val currentVersion = preferences.version
    if (!currentPath.isNullOrEmpty()) preferences.previousUnzippedPath = currentPath
    if (!currentVersion.isNullOrEmpty()) preferences.previousVersion = currentVersion
    if (version != null) preferences.version = version
    preferences.unzippedPath = bundleFile.absolutePath
    preferences.bundleName = bundleFile.name
    preferences.rollbackCount = 0
    preferences.pendingValidation = true
    OtaCrashGuard.install(context)
  }

  private fun findContentFolder(unzipDir: File): File {
    if (File(unzipDir, BUNDLE_NAME).exists() || File(unzipDir, "$BUNDLE_NAME.patch").exists()) {
      return unzipDir
    }
    val directories = unzipDir.listFiles { file -> file.isDirectory } ?: emptyArray()
    return directories.firstOrNull {
      File(it, BUNDLE_NAME).exists() || File(it, "$BUNDLE_NAME.patch").exists()
    } ?: throw IOException("The update contains no $BUNDLE_NAME")
  }

  private fun applyPatchIfPresent(bundleFile: File) {
    val patchFile = File(bundleFile.parentFile, "${bundleFile.name}.patch")
    if (bundleFile.exists() || !patchFile.isFile) return
    val base = preferences.unzippedPath?.takeIf { it.isNotEmpty() }?.let(::File)
    if (base == null || !base.isFile) throw IOException("Patch requires an installed OTA bundle as base")
    bundleFile.writeBytes(OtaPatch.apply(base.readBytes(), patchFile.readBytes()))
    patchFile.delete()
  }

  private fun readVersion(contentFolder: File): String? {
    val json = File(contentFolder, "ota.version.json")
    if (json.isFile) {
      try {
        return JSONObject(json.readText().trim()).get("version").toString()
      } catch (e: Exception) {
        Log.e(TAG, "Error parsing ota.version.json", e)
      }
    }
    val text = File(contentFolder, "ota.version")
    return if (text.isFile) text.readText().trim() else null
  }

  private fun parseVersion(content: String): String {
    if (content.startsWith("{")) {
      runCatching { JSONObject(content).get("version").toString() }.getOrNull()?.let { return it }
    }
    return content
  }

  private fun cleanupOldDirectories() {
    val directories =
      context.filesDir.listFiles { file -> file.isDirectory && file.name.startsWith(DIRECTORY_PREFIX) }
        ?: return
    if (directories.size <= 2) return
    val current = preferences.unzippedPath ?: ""
    val previous = preferences.previousUnzippedPath ?: ""
    directories
      .sortedByDescending { it.name.removePrefix(DIRECTORY_PREFIX).toLongOrNull() ?: 0L }
      .drop(2)
      .filter { !current.startsWith(it.absolutePath) && !previous.startsWith(it.absolutePath) }
      .forEach { it.deleteRecursively() }
  }

  private fun canonical(file: File) = file.canonicalPath + File.separator

  private fun downloadFile(url: String, output: File, onProgress: ((Long, Long) -> Unit)?) {
    val connection = URL(url).openConnection() as HttpURLConnection
    try {
      if (connection.responseCode !in 200..299) {
        throw IOException("Failed to download file: ${connection.responseCode}")
      }
      val total = connection.contentLengthLong
      connection.inputStream.use { input ->
        output.outputStream().use { stream ->
          val buffer = ByteArray(8 * 1024)
          var read = 0L
          while (true) {
            val count = input.read(buffer)
            if (count == -1) break
            stream.write(buffer, 0, count)
            read += count
            onProgress?.invoke(read, total)
          }
          onProgress?.invoke(read, read)
        }
      }
    } finally {
      connection.disconnect()
    }
  }

  private fun downloadText(url: String): String {
    val connection = URL(url).openConnection() as HttpURLConnection
    try {
      connection.setRequestProperty("Accept", "text/plain, */*")
      connection.setRequestProperty("Cache-Control", "no-cache, no-store")
      connection.useCaches = false
      if (connection.responseCode !in 200..299) {
        throw IOException("Failed to download text from $url: HTTP ${connection.responseCode}")
      }
      return connection.inputStream.bufferedReader().use { it.readText() }
    } finally {
      connection.disconnect()
    }
  }

  private fun unzip(zipFile: File, destination: File) {
    val root = canonical(destination)
    ZipInputStream(zipFile.inputStream()).use { zip ->
      var entry = zip.nextEntry
      while (entry != null) {
        val file = File(destination, entry.name)
        if (!canonical(file).startsWith(root) && file.canonicalPath != destination.canonicalPath) {
          throw SecurityException("Entry is outside of the target dir: ${entry.name}")
        }
        if (entry.isDirectory) {
          file.mkdirs()
        } else {
          file.parentFile?.mkdirs()
          file.outputStream().use { zip.copyTo(it) }
        }
        zip.closeEntry()
        entry = zip.nextEntry
      }
    }
  }
}
