import CryptoKit
import Foundation

/// Jellify 1.x stored everything in react-native-mmkv's `mmkv.default` file. nitro-mmkv opens the
/// same id under a hashed file name, so an upgraded install would start signed out with default
/// settings. Copies the 1.x files to the nitro-mmkv name once, before anything opens MMKV, then
/// leaves a marker. The marker, not the nitro-mmkv file, decides whether the copy has happened:
/// 2.0.0 (323) shipped without this migration and created an empty nitro-mmkv file, which must
/// not stop the copy. The 1.x files are kept so a reinstalled 1.x build still finds its data.
enum LegacyStorage {
  static let defaultStorageId = "mmkv.default"
  static let marker = ".jellify-1x-migrated"

  /// The MMKV file nitro-mmkv opens for a JS `new MMKV({ id })`.
  static func nitroStorageId(_ id: String) -> String {
    let digest = SHA256.hash(data: Data(id.utf8))
    return "nitro-ui-storage-" + digest.map { String(format: "%02x", $0) }.joined()
  }

  static func migrate() {
    let fileManager = FileManager.default
    guard let documents = fileManager.urls(for: .documentDirectory, in: .userDomainMask).first
    else { return }
    let root = documents.appendingPathComponent("mmkv", isDirectory: true)
    let legacy = root.appendingPathComponent(defaultStorageId)
    let target = root.appendingPathComponent(nitroStorageId(defaultStorageId))
    let markerFile = root.appendingPathComponent(marker)
    guard !fileManager.fileExists(atPath: markerFile.path), fileManager.fileExists(atPath: legacy.path)
    else { return }
    do {
      let legacyCrc = root.appendingPathComponent("\(defaultStorageId).crc")
      if fileManager.fileExists(atPath: legacyCrc.path) {
        try copyAtomically(legacyCrc, to: root.appendingPathComponent("\(target.lastPathComponent).crc"))
      }
      try copyAtomically(legacy, to: target)
      try Data().write(to: markerFile)
    } catch {
      NSLog("Jellify: unable to migrate 1.x storage: \(error)")
    }
  }

  private static func copyAtomically(_ source: URL, to destination: URL) throws {
    let fileManager = FileManager.default
    let temporary = destination.deletingLastPathComponent().appendingPathComponent(
      "\(destination.lastPathComponent).migrating")
    try? fileManager.removeItem(at: temporary)
    try fileManager.copyItem(at: source, to: temporary)
    try? fileManager.removeItem(at: destination)
    try fileManager.moveItem(at: temporary, to: destination)
  }
}
