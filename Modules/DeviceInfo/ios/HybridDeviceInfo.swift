import Foundation
import Security
import UIKit
internal import NitroModules

final class HybridDeviceInfo: HybridDeviceInfoSpec {
  private static let uidKey = "deviceUID"

  func getUniqueId() throws -> String {
    let resolved =
      Self.keychainValue() ?? UserDefaults.standard.string(forKey: Self.uidKey)
      ?? UIDevice.current.identifierForVendor?.uuidString ?? UUID().uuidString
    if UserDefaults.standard.object(forKey: Self.uidKey) == nil {
      UserDefaults.standard.set(resolved, forKey: Self.uidKey)
    }
    if Self.keychainValue() == nil {
      Self.addKeychainValue(resolved)
    }
    return resolved
  }

  func getDeviceName() throws -> String {
    if Thread.isMainThread {
      return MainActor.assumeIsolated { UIDevice.current.name }
    }
    return DispatchQueue.main.sync { MainActor.assumeIsolated { UIDevice.current.name } }
  }

  func getDisplayScale() throws -> Double {
    if Thread.isMainThread {
      return MainActor.assumeIsolated { Double(UIScreen.main.scale) }
    }
    return DispatchQueue.main.sync { MainActor.assumeIsolated { Double(UIScreen.main.scale) } }
  }

  func getBundleId() throws -> String {
    return Bundle.main.bundleIdentifier ?? "unknown"
  }

  func getSdCardDirectory() throws -> String? {
    return nil
  }

  private static func baseQuery() -> [String: Any] {
    return [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrAccount as String: uidKey,
      kSecAttrService as String: uidKey,
    ]
  }

  private static func keychainValue() -> String? {
    var query = baseQuery()
    query[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
    query[kSecReturnData as String] = true
    query[kSecReturnAttributes as String] = true
    var result: CFTypeRef?
    guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
      let attributes = result as? [String: Any],
      let data = attributes[kSecValueData as String] as? Data
    else { return nil }
    return String(data: data, encoding: .utf8)
  }

  private static func addKeychainValue(_ value: String) {
    var item = baseQuery()
    item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
    item[kSecValueData as String] = Data(value.utf8)
    if SecItemAdd(item as CFDictionary, nil) == errSecDuplicateItem {
      SecItemDelete(baseQuery() as CFDictionary)
      SecItemAdd(item as CFDictionary, nil)
    }
  }
}
