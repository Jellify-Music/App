internal import Foundation
internal import NitroModules
internal import UIKit

final class HybridLinking: HybridLinkingSpec {
  static func openURL(url: String) throws -> any Promise<Void> {
    guard let target = URL(string: url) else {
      throw RuntimeError("\(url) is not a valid URL.")
    }
    let promise: any Promise<Void> = .pending()
    UIApplication.shared.open(target) { opened in
      if opened {
        promise.resolve()
      } else {
        promise.reject(error: RuntimeError("No app could open \(url)."))
      }
    }
    return promise
  }
}
