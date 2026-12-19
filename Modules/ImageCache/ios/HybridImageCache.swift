import CryptoKit
import Foundation
internal import NitroModules

final class HybridImageCache: HybridImageCacheSpec {
  private static let queue = DispatchQueue(label: "app.imagecache.disk")
  private static let sizeLimit = 150 * 1024 * 1024
  private static let trimRatio = 0.7
  nonisolated(unsafe) private static var knownSize: Int?

  private static let directory: URL = {
    let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
    let directory = caches.appendingPathComponent("ImageCache", isDirectory: true)
    try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    return directory
  }()

  private static func fileURL(for key: String) -> URL {
    let digest = SHA256.hash(data: Data(key.utf8)).map { String(format: "%02x", $0) }.joined()
    return directory.appendingPathComponent(digest)
  }

  func read(key: String) throws -> any Promise<ArrayBuffer?> {
    return .parallel(Self.queue) {
      let url = Self.fileURL(for: key)
      guard let data = try? Data(contentsOf: url) else { return nil }
      try? FileManager.default.setAttributes([.modificationDate: Date()], ofItemAtPath: url.path)
      return try ArrayBuffer.copy(data: data)
    }
  }

  func write(key: String, data: ArrayBuffer) throws -> any Promise<Void> {
    let bytes = data.toData(copyIfNeeded: true)
    return .parallel(Self.queue) {
      try FileManager.default.createDirectory(at: Self.directory, withIntermediateDirectories: true)
      let url = Self.fileURL(for: key)
      let previous = (try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0
      try bytes.write(to: url, options: .atomic)
      if let known = Self.knownSize, known + bytes.count - previous <= Self.sizeLimit {
        Self.knownSize = known + bytes.count - previous
      } else {
        Self.trim()
      }
    }
  }

  private static func trim() {
    let keys: [URLResourceKey] = [.fileSizeKey, .contentModificationDateKey]
    guard
      let urls = try? FileManager.default.contentsOfDirectory(
        at: directory, includingPropertiesForKeys: keys, options: .skipsHiddenFiles)
    else { return }
    var items = urls.map { url -> (url: URL, size: Int, date: Date) in
      let values = try? url.resourceValues(forKeys: Set(keys))
      return (url, values?.fileSize ?? 0, values?.contentModificationDate ?? .distantPast)
    }
    var size = items.reduce(0) { $0 + $1.size }
    guard size > sizeLimit else {
      knownSize = size
      return
    }
    items.sort { $0.date > $1.date }
    let target = Int(Double(sizeLimit) * trimRatio)
    while size > target, let item = items.popLast() {
      size -= item.size
      try? FileManager.default.removeItem(at: item.url)
    }
    knownSize = size
  }

  func getSizeLimit() throws -> any Promise<Double> {
    return .resolved(with: Double(Self.sizeLimit))
  }

  func getSize() throws -> any Promise<Double> {
    return .parallel(Self.queue) {
      Self.knownSize = nil
      let files = try FileManager.default.contentsOfDirectory(
        at: Self.directory, includingPropertiesForKeys: [.fileSizeKey])
      return files.reduce(0.0) { total, file in
        total + Double((try? file.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0)
      }
    }
  }

  func clear() throws -> any Promise<Void> {
    return .parallel(Self.queue) {
      let files = try FileManager.default.contentsOfDirectory(at: Self.directory, includingPropertiesForKeys: nil)
      for file in files {
        try FileManager.default.removeItem(at: file)
      }
      Self.knownSize = 0
    }
  }
}
