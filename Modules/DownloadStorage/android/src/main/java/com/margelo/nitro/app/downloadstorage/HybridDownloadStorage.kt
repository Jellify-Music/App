package com.margelo.nitro.app.downloadstorage

import android.os.StatFs
import com.margelo.nitro.core.Promise
import com.margelo.nitro.nitroplayer.DownloadedTrack
import com.margelo.nitro.nitroplayer.download.DownloadDatabase
import com.margelo.nitro.nitroplayer.storage.NitroPlayerStorage
import com.margelo.nitro.renderer.AndroidHost
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.security.MessageDigest
import org.json.JSONObject

/** A copy that isn't verified yet. */
private const val UNFINISHED_SUFFIX = ".moving"

private const val RECORDS_FILE = "downloads.json"
private const val SAVE_TIMEOUT_MS = 5_000L

class HybridDownloadStorage : HybridDownloadStorageSpec() {
  private val context
    get() = AndroidHost.context.applicationContext

  private val database
    get() = DownloadDatabase.getInstance(context)

  // Where nitro-ui-player keeps downloads when it has no custom folder
  private val deviceDirectory
    get() = File(context.filesDir, "NitroPlayerDownloads")

  override fun getFreeSpace(directory: String?): Double {
    val dir = directory?.let(::File) ?: context.filesDir
    // The folder on the card is only created by the first download
    val existing = generateSequence(dir) { it.parentFile }.first { it.exists() }
    return StatFs(existing.path).availableBytes.toDouble()
  }

  override fun copyDownload(
    trackId: String,
    directory: String?,
  ): Promise<Unit> =
    Promise.parallel {
      val track = database.getDownloadedTrack(trackId) ?: throw IOException("The download is missing")
      val source = File(track.localPath)
      val targetDirectory = directory?.let(::File) ?: deviceDirectory
      if (source.parentFile == targetDirectory) return@parallel

      // Has the system create this app's own folder on every mounted volume, SD cards included
      context.getExternalFilesDirs(null)
      if (!(targetDirectory.isDirectory || targetDirectory.mkdirs() || targetDirectory.isDirectory)) {
        throw IOException("Could not create $targetDirectory")
      }

      val target = File(targetDirectory, source.name)
      val unfinished = File(targetDirectory, source.name + UNFINISHED_SUFFIX)
      try {
        val sourceDigest = copy(source, unfinished)
        if (!sourceDigest.contentEquals(digest(unfinished))) throw IOException("The copy does not match the original")
        if (!unfinished.renameTo(target)) throw IOException("Could not finish the copy")
      } finally {
        unfinished.delete()
      }

      // Deleted while it was being copied
      if (database.getDownloadedTrack(trackId) == null) {
        target.delete()
        return@parallel
      }
      record(track, target)
    }

  override fun removeLeftoverCopies(
    sdCardDirectory: String,
    keepTrackId: String?,
  ): Promise<Unit> =
    Promise.parallel {
      val directories = listOf(deviceDirectory, File(sdCardDirectory))
      database.getAllDownloadedTracks().filter { it.trackId != keepTrackId }.forEach { track ->
        val current = File(track.localPath)
        directories
          .filter { it != current.parentFile }
          .map { File(it, current.name) }
          .filter { it.isFile && it.length() == current.length() }
          .forEach { it.delete() }
      }
      directories.forEach { directory ->
        directory.listFiles { file -> file.name.endsWith(UNFINISHED_SUFFIX) }?.forEach { it.delete() }
      }
    }

  /** Copies [source] to [target], flushed to storage, and returns the digest of what was read. */
  private fun copy(
    source: File,
    target: File,
  ): ByteArray {
    val digest = MessageDigest.getInstance("SHA-256")
    FileInputStream(source).use { input ->
      FileOutputStream(target).use { output ->
        val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
        while (true) {
          val read = input.read(buffer)
          if (read == -1) break
          digest.update(buffer, 0, read)
          output.write(buffer, 0, read)
        }
        output.fd.sync()
      }
    }
    return digest.digest()
  }

  private fun digest(file: File): ByteArray {
    val digest = MessageDigest.getInstance("SHA-256")
    FileInputStream(file).use { input ->
      val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
      while (true) {
        val read = input.read(buffer)
        if (read == -1) break
        digest.update(buffer, 0, read)
      }
    }
    return digest.digest()
  }

  /**
   * Points the download at [target]. The player saves records in the background and swallows
   * errors, so this waits until the new path is on disk before the original may be deleted.
   */
  private fun record(
    track: DownloadedTrack,
    target: File,
  ) {
    database.saveDownloadedTrack(track.copy(localPath = target.path), null)

    val deadline = System.currentTimeMillis() + SAVE_TIMEOUT_MS
    while (savedPath(track.trackId) != target.path) {
      if (System.currentTimeMillis() > deadline) {
        database.saveDownloadedTrack(track, null)
        target.delete()
        throw IOException("Could not save the download's new location")
      }
      Thread.sleep(20)
    }
    FileOutputStream(File(context.filesDir, "nitroplayer/$RECORDS_FILE"), true).use { it.fd.sync() }
  }

  private fun savedPath(trackId: String): String? =
    NitroPlayerStorage
      .read(context, RECORDS_FILE)
      ?.let { JSONObject(it).optJSONObject("downloadedTracks")?.optJSONObject(trackId)?.optString("localPath") }

  companion object : HybridDownloadStorageSpec.Companion {
    override fun constructor() = HybridDownloadStorage()
  }
}
