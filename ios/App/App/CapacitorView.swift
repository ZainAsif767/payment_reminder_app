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

@objc(BillInbox)
final class BillInbox: CAPPlugin, CAPBridgedPlugin {
    let identifier = "BillInbox"
    let jsName = "BillInbox"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "check", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "take", returnType: CAPPluginReturnPromise)
    ]
    private func pending() -> URL? {
        let files = FileManager.default
        guard let url = files.containerURL(forSecurityApplicationGroupIdentifier: "group.com.zainasif.duewise")?.appendingPathComponent("Library/Caches/bill.txt"),
              let date = try? url.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate else { return nil }
        if abs(date.timeIntervalSinceNow) > 300 {
            try? files.removeItem(at: url)
            return nil
        }
        return url
    }
    @objc func check(_ call: CAPPluginCall) {
        call.resolve(["available": pending() != nil])
    }
    @objc func take(_ call: CAPPluginCall) {
        guard let url = pending() else { call.resolve(); return }
        defer { try? FileManager.default.removeItem(at: url) }
        if call.getBool("discard") == true { call.resolve(); return }
        guard let text = try? String(contentsOf: url, encoding: .utf8) else {
            call.reject("Could not read the shared bill")
            return
        }
        call.resolve(["text": text])
    }
}

final class DuewiseController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        if #available(iOS 26.0, *) {
            bridge?.registerPluginInstance(WorkspaceTabs())
        }
        bridge?.registerPluginInstance(WidgetBridge())
        bridge?.registerPluginInstance(Identity())
        bridge?.registerPluginInstance(BillInbox())
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        DuewiseController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
