import UIKit
import StoreKit
import GoogleSignIn
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = SavrulViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        let remaining = URLContexts.filter { !GIDSignIn.sharedInstance.handle($0.url) }
        if !remaining.isEmpty { SceneDelegateProxy.shared.scene(scene, openURLContexts: Set(remaining)) }
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

/// Capacitor ekranı + oyuna özel eklenti kaydı.
class SavrulViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(SavrulAuthPlugin())
        bridge?.registerPluginInstance(SavrulCloudPlugin())
        bridge?.registerPluginInstance(SavrulReviewPlugin())
    }
}

/// Oyuncunun kendi iCloud'undaki küçük kayıt alanı (en çok 1 MB). Kurallar www/cloud.js dosyasında.
/// Çalışması için App hedefinde iCloud > Key-value storage yeteneği açık olmalı; yoksa oyun etkilenmez, yedek alınmaz.
@objc(SavrulCloudPlugin)
public class SavrulCloudPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SavrulCloudPlugin"
    public let jsName = "SavrulCloud"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise)
    ]
    private let store = NSUbiquitousKeyValueStore.default
    private let prefix = "slot."

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(changed(_:)),
                                               name: NSUbiquitousKeyValueStore.didChangeExternallyNotification, object: store)
        store.synchronize()
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    @objc private func changed(_ note: Notification) {
        let reason = note.userInfo?[NSUbiquitousKeyValueStoreChangeReasonKey] as? Int
        if reason == NSUbiquitousKeyValueStoreQuotaViolationChange {
            notifyListeners("quota", data: [:])
            return
        }
        notifyListeners("change", data: [:])
    }

    @objc public func read(_ call: CAPPluginCall) {
        var slots: [String: String] = [:]
        for (key, value) in store.dictionaryRepresentation where key.hasPrefix(prefix) {
            if let text = value as? String {
                slots[String(key.dropFirst(prefix.count))] = text
            }
        }
        call.resolve(["slots": slots])
    }

    @objc public func write(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty, id.count <= 32, let value = call.getString("value") else {
            call.reject("id ve value gerekli")
            return
        }
        store.set(value, forKey: prefix + id)
        guard store.synchronize() else {
            call.reject("iCloud kaydı eşitlenemedi")
            return
        }
        call.resolve()
    }

    @objc public func remove(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty else {
            call.reject("id gerekli")
            return
        }
        store.removeObject(forKey: prefix + id)
        call.resolve()
    }
}

/// Apple'ın App Store puan penceresi. Ne zaman isteneceğine www/game.js (askRating) karar verir;
/// gösterip göstermemek Apple'a aittir. Geliştirme derlemesinde her istekte görünür, TestFlight'ta hiç görünmez.
@objc(SavrulReviewPlugin)
public class SavrulReviewPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SavrulReviewPlugin"
    public let jsName = "SavrulReview"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise)
    ]

    @objc public func request(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let scene = self?.bridge?.viewController?.view.window?.windowScene else {
                call.reject("ekran yok")
                return
            }
            SKStoreReviewController.requestReview(in: scene)
            call.resolve()
        }
    }
}
