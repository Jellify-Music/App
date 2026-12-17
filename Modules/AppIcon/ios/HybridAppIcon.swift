internal import NitroModules
internal import UIKit

final class HybridAppIcon: HybridAppIconSpec {
  private static let defaultName = "Default"

  func getActiveIcon() throws -> any Promise<String> {
    return .async {
      await MainActor.run { UIApplication.shared.alternateIconName ?? Self.defaultName }
    }
  }

  func setIcon(name: String) throws -> any Promise<Void> {
    return .async {
      try await MainActor.run {
        guard UIApplication.shared.supportsAlternateIcons else { throw AppIconError.unsupported }
        guard !name.isEmpty else { throw AppIconError.invalidName }
        guard name != (UIApplication.shared.alternateIconName ?? Self.defaultName) else {
          throw AppIconError.alreadyInUse
        }
      }
      try await UIApplication.shared.setAlternateIconName(name == Self.defaultName ? nil : name)
    }
  }
}

private enum AppIconError: Error, LocalizedError {
  case unsupported, invalidName, alreadyInUse

  var errorDescription: String? {
    switch self {
    case .unsupported: "iOS: Alternate icons are not supported on this device."
    case .invalidName: "Invalid iconName: iconName cannot be nil or empty."
    case .alreadyInUse: "iOS: The specified icon is already in use."
    }
  }
}
