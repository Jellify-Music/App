import Foundation

private let bundleName = "main.hbc"
private let directoryPrefix = "ota_unzipped_"

final class OtaManager {
  private let preferences = OtaPreferences()

  var storedVersion: String? { preferences.version }
  var storedPath: String? { preferences.unzippedPath }
  var blacklistedVersionsJson: String { preferences.blacklistedVersionsJson }
  var rollbackHistoryJson: String { preferences.rollbackHistoryJson }
  var rollbackHistoryLength: Int { preferences.rollbackHistory.count }

  var notifiedRollbackCount: Int {
    get { preferences.notifiedRollbackCount }
    set { preferences.notifiedRollbackCount = newValue }
  }

  private var documents: URL {
    FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
  }

  func checkForUpdates(_ versionCheckUrl: String) throws -> Bool {
    let remoteVersion = Self.parseVersion(
      try downloadText(versionCheckUrl).trimmingCharacters(in: .whitespacesAndNewlines))
    if preferences.blacklistedVersions.contains(remoteVersion) { return false }
    return preferences.version != remoteVersion
  }

  func downloadAndUnzip(
    _ downloadUrl: String, onProgress: ((Int64, Int64) -> Void)?, bundleFilePath: String?
  ) throws -> String {
    let fileManager = FileManager.default
    let zipFile = documents.appendingPathComponent("ota_update_\(UUID().uuidString).zip")
    let unzipDir = documents.appendingPathComponent(
      "\(directoryPrefix)\(Int(Date().timeIntervalSince1970 * 1000))")
    var committed = false
    defer {
      try? fileManager.removeItem(at: zipFile)
      if !committed { try? fileManager.removeItem(at: unzipDir) }
    }

    guard let url = URL(string: downloadUrl) else { throw Self.error("Invalid download URL") }
    try downloadFile(url, to: zipFile, onProgress: onProgress)
    try fileManager.createDirectory(at: unzipDir, withIntermediateDirectories: true)
    try OtaZip.unzip(zipFile, to: unzipDir)

    let bundleFile: URL
    let contentFolder: URL
    if let bundleFilePath, !bundleFilePath.isEmpty {
      bundleFile = unzipDir.appendingPathComponent(bundleFilePath)
      contentFolder = bundleFile.deletingLastPathComponent()
    } else {
      contentFolder = try findContentFolder(unzipDir)
      bundleFile = contentFolder.appendingPathComponent(bundleName)
    }
    try applyPatchIfPresent(bundleFile)
    guard fileManager.fileExists(atPath: bundleFile.path) else {
      throw Self.error("The update contains no \(bundleFile.lastPathComponent)")
    }
    guard bundleFile.standardizedFileURL.path.hasPrefix(unzipDir.standardizedFileURL.path + "/")
    else { throw Self.error("Bundle path is outside of the update") }

    let version = readVersion(contentFolder)
    if let version, version == preferences.version, let installed = preferences.unzippedPath,
      !installed.isEmpty, fileManager.fileExists(atPath: installed)
    {
      // A stale manifest offered the installed version again: keep it, and the rollback target
      return URL(fileURLWithPath: installed).deletingLastPathComponent().path
    }
    commit(bundleFile, version: version)
    committed = true
    cleanupOldDirectories()
    return contentFolder.path
  }

  func rollBack(reason: String) { preferences.rollBack(reason: reason) }

  func confirm() { preferences.pendingValidation = false }

  func markCurrentBundleAsBad(reason: String) {
    preferences.rollBack(reason: "manual")
    var history = preferences.rollbackHistory
    if !history.isEmpty {
      history[history.count - 1]["reason"] = reason
      preferences.rollbackHistory = history
    }
  }

  private func commit(_ bundleFile: URL, version: String?) {
    if let current = preferences.unzippedPath, !current.isEmpty {
      preferences.previousUnzippedPath = current
    }
    if let current = preferences.version, !current.isEmpty { preferences.previousVersion = current }
    if let version { preferences.version = version }
    preferences.unzippedPath = bundleFile.path
    preferences.bundleName = bundleFile.lastPathComponent
    preferences.rollbackCount = 0
    preferences.pendingValidation = true
    OtaCrashGuard.install()
  }

  private func findContentFolder(_ unzipDir: URL) throws -> URL {
    let fileManager = FileManager.default
    func hasBundle(_ directory: URL) -> Bool {
      fileManager.fileExists(atPath: directory.appendingPathComponent(bundleName).path)
        || fileManager.fileExists(atPath: directory.appendingPathComponent(bundleName + ".patch").path)
    }
    if hasBundle(unzipDir) { return unzipDir }
    let contents =
      try fileManager.contentsOfDirectory(
        at: unzipDir, includingPropertiesForKeys: [.isDirectoryKey])
    for item in contents
    where (try? item.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true
      && hasBundle(item)
    {
      return item
    }
    throw Self.error("The update contains no \(bundleName)")
  }

  private func applyPatchIfPresent(_ bundleFile: URL) throws {
    let fileManager = FileManager.default
    let patchFile = bundleFile.deletingLastPathComponent().appendingPathComponent(
      bundleFile.lastPathComponent + ".patch")
    guard !fileManager.fileExists(atPath: bundleFile.path),
      fileManager.fileExists(atPath: patchFile.path)
    else { return }
    var isDirectory: ObjCBool = false
    guard let base = preferences.unzippedPath, !base.isEmpty,
      fileManager.fileExists(atPath: base, isDirectory: &isDirectory), !isDirectory.boolValue
    else { throw Self.error("Patch requires an installed OTA bundle as base") }
    let bytes = try OtaPatch.apply(
      old: [UInt8](try Data(contentsOf: URL(fileURLWithPath: base))),
      patch: [UInt8](try Data(contentsOf: patchFile)))
    try Data(bytes).write(to: bundleFile, options: .atomic)
    try? fileManager.removeItem(at: patchFile)
  }

  private func readVersion(_ contentFolder: URL) -> String? {
    let json = contentFolder.appendingPathComponent("ota.version.json")
    if let data = try? Data(contentsOf: json),
      let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
      let version = object["version"]
    {
      return "\(version)"
    }
    let text = contentFolder.appendingPathComponent("ota.version")
    return (try? String(contentsOf: text, encoding: .utf8))?.trimmingCharacters(
      in: .whitespacesAndNewlines)
  }

  private static func parseVersion(_ content: String) -> String {
    if content.hasPrefix("{"), let data = content.data(using: .utf8),
      let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
      let version = object["version"]
    {
      return "\(version)"
    }
    return content
  }

  private func cleanupOldDirectories() {
    let fileManager = FileManager.default
    guard
      let contents = try? fileManager.contentsOfDirectory(
        at: documents, includingPropertiesForKeys: [.isDirectoryKey])
    else { return }
    let directories = contents.filter {
      $0.lastPathComponent.hasPrefix(directoryPrefix)
        && (try? $0.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true
    }
    guard directories.count > 2 else { return }
    let current = preferences.unzippedPath ?? ""
    let previous = preferences.previousUnzippedPath ?? ""
    func timestamp(_ url: URL) -> Int {
      Int(url.lastPathComponent.replacingOccurrences(of: directoryPrefix, with: "")) ?? 0
    }
    directories
      .sorted { timestamp($0) > timestamp($1) }
      .dropFirst(2)
      .filter { !current.hasPrefix($0.path) && !previous.hasPrefix($0.path) }
      .forEach { try? fileManager.removeItem(at: $0) }
  }

  private func downloadFile(_ url: URL, to destination: URL, onProgress: ((Int64, Int64) -> Void)?)
    throws
  {
    var failure: Error?
    let semaphore = DispatchSemaphore(value: 0)
    var observation: NSKeyValueObservation?
    let task = URLSession.shared.downloadTask(with: url) { temporary, response, error in
      observation?.invalidate()
      defer { semaphore.signal() }
      if let error {
        failure = error
        return
      }
      if let http = response as? HTTPURLResponse, !(200..<300).contains(http.statusCode) {
        failure = Self.error("Failed to download file: \(http.statusCode)")
        return
      }
      guard let temporary else {
        failure = Self.error("No file downloaded")
        return
      }
      do {
        try? FileManager.default.removeItem(at: destination)
        try FileManager.default.moveItem(at: temporary, to: destination)
        if let size = try FileManager.default.attributesOfItem(atPath: destination.path)[.size]
          as? Int64
        {
          onProgress?(size, size)
        }
      } catch {
        failure = error
      }
    }
    if let onProgress {
      observation = task.observe(\.countOfBytesReceived, options: [.new]) { task, _ in
        onProgress(task.countOfBytesReceived, task.countOfBytesExpectedToReceive)
      }
    }
    task.resume()
    semaphore.wait()
    if let failure { throw failure }
  }

  private func downloadText(_ urlString: String) throws -> String {
    guard let url = URL(string: urlString) else { throw Self.error("Invalid URL: \(urlString)") }
    var request = URLRequest(url: url)
    request.setValue("text/plain, */*", forHTTPHeaderField: "Accept")
    request.cachePolicy = .reloadIgnoringLocalAndRemoteCacheData
    var result: Result<String, Error> = .failure(Self.error("No data received"))
    let semaphore = DispatchSemaphore(value: 0)
    URLSession.shared.dataTask(with: request) { data, response, error in
      defer { semaphore.signal() }
      if let error {
        result = .failure(error)
      } else if let http = response as? HTTPURLResponse, !(200..<300).contains(http.statusCode) {
        result = .failure(Self.error("HTTP error: \(http.statusCode)"))
      } else if let data, let text = String(data: data, encoding: .utf8) {
        result = .success(text)
      }
    }.resume()
    semaphore.wait()
    return try result.get()
  }

  private static func error(_ message: String) -> NSError {
    NSError(domain: "Ota", code: -1, userInfo: [NSLocalizedDescriptionKey: message])
  }
}
