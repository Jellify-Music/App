internal import Network

extension NetInfoNativeState {
  init(path: NWPath) {
    let type = NetInfoStateType(path: path)
    self.init(type: type, isConnected: type != .none, isInternetReachable: nil)
  }
}
