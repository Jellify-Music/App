internal import NitroModules

final class HybridAndroidPermissions: HybridAndroidPermissionsSpec {
  func getApiLevel() throws -> Double {
    return 0
  }

  func request(permission: String) throws -> any Promise<Bool> {
    return .resolved(with: true)
  }
}
