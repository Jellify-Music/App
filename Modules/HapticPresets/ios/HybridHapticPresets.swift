internal import NitroModules
internal import Pulsar
internal import UIKit

final class HybridHapticPresets: HybridHapticPresetsSpec {
  private static let pulsar = Pulsar()

  static func play(name: String) throws {
    guard UIApplication.shared.applicationState == .active else { return }
    pulsar.getPresets().getByName(name)?.play()
  }

  static func enableHaptics(state: Bool) throws {
    pulsar.enableHaptics(state: state)
  }

  static func enableSound(state: Bool) throws {
    pulsar.enableSound(state: state)
  }
}
