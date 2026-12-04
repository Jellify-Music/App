internal import NitroModules
internal import UIKit

final class HybridAlertDialog: HybridAlertDialogSpec {
  private weak var controller: UIAlertController?
  private var handlers: [() -> Void] = []

  func show(
    title: String,
    message: String,
    buttons: [AlertDialogButton],
    cancelable: Bool,
    onAction: any Callback<(Double), Void>,
    onDismiss: any Callback<(), Void>
  ) throws {
    let alert = UIAlertController(
      title: title.isEmpty ? nil : title,
      message: message.isEmpty ? nil : message,
      preferredStyle: .alert
    )
    handlers = []
    for (index, button) in buttons.enumerated() {
      let style: UIAlertAction.Style =
        switch button.style {
        case .cancel: .cancel
        case .destructive: .destructive
        case .default: .default
        }
      let handler = { onAction(Double(index)) }
      handlers.append(handler)
      alert.addAction(UIAlertAction(title: button.text, style: style) { _ in handler() })
    }
    guard let presenter = Self.topViewController() else {
      throw RuntimeError.error(withMessage: "No view controller can present the alert.")
    }
    controller = alert
    presenter.present(alert, animated: true)
  }

  func isPresented() throws -> Bool {
    controller?.presentingViewController != nil
  }

  func pressButton(index: Double) throws {
    guard index >= 0, Int(index) < handlers.count, let alert = controller else { return }
    let handler = handlers[Int(index)]
    alert.dismiss(animated: false) { handler() }
  }

  private static func topViewController() -> UIViewController? {
    var top = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
      .first(where: { $0.isKeyWindow })?
      .rootViewController
    while let presented = top?.presentedViewController {
      top = presented
    }
    return top
  }
}
