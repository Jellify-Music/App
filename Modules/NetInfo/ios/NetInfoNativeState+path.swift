internal import Network

extension NetInfoNativeState {
  init(path: NWPath) {
    let isConnected = path.status == .satisfied
    self.init(type: NetInfoStateType(path: path), isConnected: isConnected, isInternetReachable: isConnected)
  }
}
