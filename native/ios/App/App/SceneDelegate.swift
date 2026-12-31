import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    /// One id per real start of the app; index.html plays the S only when it's new. iOS hands it back after clearing the app
    /// in the background, and deletes it when the person swipes the app away.
    static var launchId: String?
    private static let activity = "com.kotiskwok.nyclist.launch"

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        // Before the web view is made: it reads the id as it loads.
        if SceneDelegate.launchId == nil {
            SceneDelegate.launchId = session.stateRestorationActivity?.userInfo?["id"] as? String ?? UUID().uuidString
        }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = ViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func stateRestorationActivity(for scene: UIScene) -> NSUserActivity? {
        guard let id = SceneDelegate.launchId else { return nil }
        let state = NSUserActivity(activityType: SceneDelegate.activity)
        state.addUserInfoEntries(from: ["id": id])
        return state
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
