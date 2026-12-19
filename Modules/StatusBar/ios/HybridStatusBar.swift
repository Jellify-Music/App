internal import NitroModules
internal import UIKit

nonisolated(unsafe) private var currentStyle: UIStatusBarStyle = .default
nonisolated(unsafe) private var patchedClasses: Set<ObjectIdentifier> = []

final class HybridStatusBar: HybridStatusBarSpec {
  private var modalCount = 0

  func setStyle(style: StatusBarStyleName) throws {
    if #available(iOS 27, *) { return }
    currentStyle =
      switch style {
      case .light: .lightContent
      case .dark: .darkContent
      case .default: .default
      }
    onMain { Self.apply() }
  }

  func setModalOpen(open: Bool) throws {
    modalCount = open ? modalCount + 1 : max(modalCount - 1, 0)
  }

  func getModalCount() throws -> Double { Double(modalCount) }

  func isDarkContent() throws -> Bool { try getStyle() == .dark }

  func getStyle() throws -> StatusBarStyleName {
    let native = onMain { Self.rootViewController()?.preferredStatusBarStyle ?? currentStyle }
    return switch native {
    case .lightContent: .light
    case .darkContent: .dark
    default: .default
    }
  }

  private static func rootViewController() -> UIViewController? {
    UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
      .first(where: { $0.isKeyWindow })?
      .rootViewController
  }

  private static func apply() {
    var controller = rootViewController()
    while let current = controller {
      patch(type(of: current))
      current.setNeedsStatusBarAppearanceUpdate()
      controller = current.presentedViewController
    }
  }

  private static func patch(_ cls: AnyClass) {
    guard patchedClasses.insert(ObjectIdentifier(cls)).inserted else { return }
    let block: @convention(block) (AnyObject) -> Int = { _ in currentStyle.rawValue }
    class_replaceMethod(
      cls,
      #selector(getter: UIViewController.preferredStatusBarStyle),
      imp_implementationWithBlock(block),
      "q@:"
    )
  }
}

private func onMain<T>(_ work: () -> T) -> T {
  Thread.isMainThread ? work() : DispatchQueue.main.sync(execute: work)
}
