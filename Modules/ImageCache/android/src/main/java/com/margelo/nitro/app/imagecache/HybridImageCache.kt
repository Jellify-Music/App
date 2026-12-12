package com.margelo.nitro.app.imagecache

import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost
import java.io.File
import android.os.StatFs
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicLong

@Keep
@DoNotStrip
class HybridImageCache : HybridImageCacheSpec() {
  private val directory: File
    get() = File(AndroidHost.context.applicationContext.cacheDir, "ImageCache").also { it.mkdirs() }

  private val maxSize: Long by lazy {
    try {
      val stats = StatFs(directory.absolutePath)
      (MAX_SIZE_PERCENT * stats.blockCountLong * stats.blockSizeLong)
        .toLong()
        .coerceIn(MIN_SIZE_BYTES, MAX_SIZE_BYTES)
    } catch (_: Exception) {
      MIN_SIZE_BYTES
    }
  }

  private fun touch(file: File) {
    while (true) {
      val last = lastTouch.get()
      val next = maxOf(System.currentTimeMillis(), last + 1)
      if (lastTouch.compareAndSet(last, next)) {
        file.setLastModified(next)
        return
      }
    }
  }

  private fun entries(): List<File> =
    directory.listFiles()?.filter { it.isFile && it.extension != "tmp" } ?: emptyList()

  private fun trim() {
    val files = entries().map { Triple(it, it.lastModified(), it.length()) }.sortedBy { it.second }.toMutableList()
    var size = files.sumOf { it.third }
    if (size > maxSize) {
      val target = (maxSize * TRIM_RATIO).toLong()
      while (size > target && files.isNotEmpty()) {
        val oldest = files.removeAt(0)
        size -= oldest.third
        oldest.first.delete()
      }
    }
    knownSize = size
  }

  private fun added(bytes: Long) {
    synchronized(sizeLock) {
      val known = knownSize
      if (known == null || known + bytes > maxSize) trim() else knownSize = known + bytes
    }
  }

  private fun file(key: String): File {
    val digest = MessageDigest.getInstance("SHA-256").digest(key.toByteArray())
    return File(directory, digest.joinToString("") { "%02x".format(it) })
  }

  override fun read(key: String): Promise<ArrayBuffer?> =
    Promise.parallel {
      val file = file(key)
      if (file.isFile) {
        val bytes = file.readBytes()
        touch(file)
        ArrayBuffer.copy(bytes)
      } else null
    }

  override fun write(key: String, data: ArrayBuffer): Promise<Unit> {
    val bytes = data.toByteArray()
    return Promise.parallel {
      val target = file(key)
      val temporary = File(target.parentFile, "${target.name}.tmp")
      val previous = target.length()
      temporary.writeBytes(bytes)
      if (!temporary.renameTo(target)) {
        temporary.delete()
        throw IllegalStateException("Could not move the cached image into place")
      }
      touch(target)
      added(bytes.size - previous)
      Unit
    }
  }

  override fun getSize(): Promise<Double> =
    Promise.parallel {
      synchronized(sizeLock) { knownSize = null }
      entries().sumOf { it.length() }.toDouble()
    }

  override fun getSizeLimit(): Promise<Double> = Promise.parallel { maxSize.toDouble() }

  override fun clear(): Promise<Unit> =
    Promise.parallel {
      synchronized(sizeLock) {
        directory.listFiles()?.forEach { it.delete() }
        knownSize = 0
      }
      Unit
    }

  companion object : HybridImageCacheSpec.Companion {
    private const val MAX_SIZE_PERCENT = 0.02
    private const val MIN_SIZE_BYTES = 10L * 1024 * 1024
    private const val MAX_SIZE_BYTES = 250L * 1024 * 1024
    private const val TRIM_RATIO = 0.7
    private val lastTouch = AtomicLong(0)
    private val sizeLock = Any()
    private var knownSize: Long? = null

    override fun constructor() = HybridImageCache()
  }
}
