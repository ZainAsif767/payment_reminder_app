import Capacitor
import UIKit
import WebKit

/// Keep one WKWebView and let UIKit own the interactive Liquid Glass control.
@available(iOS 26.0, *)
@objc(WorkspaceTabs)
final class WorkspaceTabs: CAPPlugin, CAPBridgedPlugin, UITabBarDelegate {
    let identifier = "WorkspaceTabs"
    let jsName = "WorkspaceTabs"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "sync", returnType: CAPPluginReturnPromise)
    ]

    private var bar: UITabBar?
    private var visible = false
    private var keyboardVisible = false

    private func install(in host: UIView) -> UITabBar {
        let tabs = UITabBar()
        tabs.delegate = self
        tabs.tintColor = UIColor { traits in
            traits.userInterfaceStyle == .dark
                ? UIColor(red: 140/255, green: 225/255, blue: 184/255, alpha: 1)
                : UIColor(red: 16/255, green: 89/255, blue: 66/255, alpha: 1)
        }
        let sections = [
            ("Today", "house"),
            ("Plan", "wallet.bifold"),
            ("People", "person.2"),
            ("Calendar", "calendar")
        ]
        tabs.items = sections.enumerated().map { index, section in
            let (name, symbol) = section
            let item = UITabBarItem(title: name, image: UIImage(systemName: symbol), tag: index)
            item.accessibilityIdentifier = "workspace." + name.lowercased()
            return item
        }
        if let scrollView = bridge?.webView?.scrollView {
            let edge = UIScrollEdgeElementContainerInteraction()
            edge.scrollView = scrollView
            edge.edge = .bottom
            scrollView.bottomEdgeEffect.style = .soft
            tabs.addInteraction(edge)
        }
        tabs.translatesAutoresizingMaskIntoConstraints = false
        host.addSubview(tabs)
        NSLayoutConstraint.activate([
            tabs.centerXAnchor.constraint(equalTo: host.centerXAnchor),
            tabs.widthAnchor.constraint(equalTo: host.widthAnchor),
            tabs.bottomAnchor.constraint(equalTo: host.bottomAnchor)
        ])
        for name in [UIResponder.keyboardWillShowNotification, UIResponder.keyboardWillHideNotification] {
            NotificationCenter.default.addObserver(self, selector: #selector(keyboardChanged), name: name, object: nil)
        }
        bar = tabs
        return tabs
    }

    @objc private func keyboardChanged(_ note: Notification) {
        keyboardVisible = note.name == UIResponder.keyboardWillShowNotification
        bar?.isHidden = keyboardVisible || !visible
    }

    @objc func sync(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let host = self.bridge?.viewController?.view else {
                call.reject("Workspace is unavailable")
                return
            }
            self.visible = call.getBool("visible") ?? false
            if self.visible {
                let tabs = self.bar ?? self.install(in: host)
                let dark = call.getBool("dark") == true
                tabs.overrideUserInterfaceStyle = dark ? .dark : .light
                // UIKit samples the scroll view behind the glass, outside the HTML surface.
                let backdrop = dark ? UIColor(red: 11/255, green: 24/255, blue: 21/255, alpha: 1) : UIColor.white
                self.bridge?.webView?.backgroundColor = backdrop
                self.bridge?.webView?.scrollView.backgroundColor = backdrop
                self.bridge?.webView?.underPageBackgroundColor = backdrop
                guard let item = tabs.items?.first(where: { $0.title == call.getString("selection") }) else {
                    call.reject("Unknown tab")
                    return
                }
                if item !== tabs.selectedItem { tabs.selectedItem = item }
            }
            self.bar?.isHidden = !self.visible || self.keyboardVisible
            call.resolve()
        }
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        guard visible, let name = item.title else { return }
        notifyListeners("select", data: ["selection": name])
    }
}
