import UIKit
import WebKit
import Capacitor

/// The app's web view, plus the app's own native plugin (the share-sheet inbox).
class ViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AppGroupPlugin())
        // Runs before the page on every load, so index.html knows a real start from a page iOS cleared and reloaded.
        if let id = SceneDelegate.launchId {
            webView?.configuration.userContentController.addUserScript(
                WKUserScript(source: "window.__launchId = '\(id)';", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
    }
}
