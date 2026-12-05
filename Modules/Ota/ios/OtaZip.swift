import Compression
import Foundation

enum OtaZip {
  static func unzip(_ file: URL, to destination: URL) throws {
    let data = try Data(contentsOf: file, options: .mappedIfSafe)
    let root = destination.standardizedFileURL.path + "/"
    let fileManager = FileManager.default
    for entry in try entries(of: data) {
      let target = destination.appendingPathComponent(entry.name).standardizedFileURL
      guard (target.path + "/").hasPrefix(root) else {
        throw error("Entry is outside of the target dir: \(entry.name)")
      }
      if entry.name.hasSuffix("/") {
        try fileManager.createDirectory(at: target, withIntermediateDirectories: true)
        continue
      }
      try fileManager.createDirectory(
        at: target.deletingLastPathComponent(), withIntermediateDirectories: true)
      try content(of: entry, in: data).write(to: target)
    }
  }

  private struct Entry {
    let name: String
    let method: UInt16
    let compressedSize: Int
    let size: Int
    let headerOffset: Int
  }

  private static func entries(of data: Data) throws -> [Entry] {
    guard data.count >= 22 else { throw error("Not a zip archive") }
    var end = data.count - 22
    while end >= 0, read32(data, end) != 0x0605_4b50 { end -= 1 }
    guard end >= 0 else { throw error("Not a zip archive") }
    let count = Int(read16(data, end + 10))
    var offset = Int(read32(data, end + 16))
    var entries: [Entry] = []
    for _ in 0..<count {
      guard offset + 46 <= data.count, read32(data, offset) == 0x0201_4b50 else {
        throw error("Corrupt zip directory")
      }
      let nameLength = Int(read16(data, offset + 28))
      let extraLength = Int(read16(data, offset + 30))
      let commentLength = Int(read16(data, offset + 32))
      let nameStart = offset + 46
      guard nameStart + nameLength <= data.count else { throw error("Corrupt zip directory") }
      let name = String(decoding: data[nameStart..<nameStart + nameLength], as: UTF8.self)
      entries.append(
        Entry(
          name: name,
          method: read16(data, offset + 10),
          compressedSize: Int(read32(data, offset + 20)),
          size: Int(read32(data, offset + 24)),
          headerOffset: Int(read32(data, offset + 42))))
      offset = nameStart + nameLength + extraLength + commentLength
    }
    return entries
  }

  private static func content(of entry: Entry, in data: Data) throws -> Data {
    let header = entry.headerOffset
    guard header + 30 <= data.count, read32(data, header) == 0x0403_4b50 else {
      throw error("Corrupt zip entry")
    }
    let start = header + 30 + Int(read16(data, header + 26)) + Int(read16(data, header + 28))
    guard start + entry.compressedSize <= data.count else { throw error("Corrupt zip entry") }
    let compressed = data[start..<start + entry.compressedSize]
    switch entry.method {
    case 0:
      return Data(compressed)
    case 8:
      if entry.size == 0 { return Data() }
      var output = Data(count: entry.size)
      let written = output.withUnsafeMutableBytes { out in
        compressed.withUnsafeBytes { input in
          compression_decode_buffer(
            out.bindMemory(to: UInt8.self).baseAddress!, entry.size,
            input.bindMemory(to: UInt8.self).baseAddress!, entry.compressedSize,
            nil, COMPRESSION_ZLIB)
        }
      }
      guard written == entry.size else { throw error("Could not inflate \(entry.name)") }
      return output
    default:
      throw error("Unsupported zip compression method \(entry.method)")
    }
  }

  private static func read16(_ data: Data, _ i: Int) -> UInt16 {
    UInt16(data[data.startIndex + i]) | UInt16(data[data.startIndex + i + 1]) << 8
  }

  private static func read32(_ data: Data, _ i: Int) -> UInt32 {
    UInt32(read16(data, i)) | UInt32(read16(data, i + 2)) << 16
  }

  private static func error(_ message: String) -> NSError {
    NSError(domain: "Ota", code: -1, userInfo: [NSLocalizedDescriptionKey: message])
  }
}
