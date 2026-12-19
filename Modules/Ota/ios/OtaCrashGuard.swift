import Foundation

nonisolated(unsafe) private var guardInstalled = false
nonisolated(unsafe) private var previousExceptionHandler: NSUncaughtExceptionHandler?

private func rollBackIfPending() {
  let preferences = OtaPreferences()
  if preferences.pendingValidation { preferences.rollBack(reason: "crash_detected") }
}

private func handleSignal(_ received: Int32) {
  rollBackIfPending()
  signal(received, SIG_DFL)
  raise(received)
}

private func handleException(_ exception: NSException) {
  rollBackIfPending()
  previousExceptionHandler?(exception)
}

enum OtaCrashGuard {
  static func install() {
    guard !guardInstalled else { return }
    guardInstalled = true
    for signalNumber in [SIGABRT, SIGILL, SIGTRAP, SIGSEGV, SIGFPE, SIGBUS] {
      signal(signalNumber, handleSignal)
    }
    previousExceptionHandler = NSGetUncaughtExceptionHandler()
    NSSetUncaughtExceptionHandler(handleException)
  }
}
