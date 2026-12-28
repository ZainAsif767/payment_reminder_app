import SwiftUI
import Capacitor
import WidgetKit

@objc(WidgetBridge)
final class WidgetBridge: CAPPlugin, CAPBridgedPlugin {
    let identifier = "WidgetBridge"
    let jsName = "DuewiseWidget"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise)]

    @objc func update(_ call: CAPPluginCall) {
        let prefs = UserDefaults(suiteName: "group.com.zainasif.duewise")
        prefs?.set(call.getInt("count") ?? -1, forKey: "count")
        prefs?.set(call.getString("action"), forKey: "action")
        prefs?.set(Date(), forKey: "updated")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}

final class DuewiseController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetBridge())
        bridge?.registerPluginInstance(Identity())
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        DuewiseController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
