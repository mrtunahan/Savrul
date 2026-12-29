import AuthenticationServices
import Capacitor
import GoogleSignIn

@objc(SavrulAuthPlugin)
public final class SavrulAuthPlugin: CAPPlugin, CAPBridgedPlugin,
    ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "SavrulAuthPlugin"
    public let jsName = "SavrulAuth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "options", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signOut", returnType: CAPPluginReturnPromise)
    ]

    private var pending: CAPPluginCall?
    private var window: UIWindow?
    private var googleID: String? {
        guard let id = Bundle.main.object(forInfoDictionaryKey: "GIDClientID") as? String,
              id.hasSuffix(".apps.googleusercontent.com"), id.first?.isNumber == true else { return nil }
        return id
    }

    @objc func options(_ call: CAPPluginCall) {
        call.resolve(["google": googleID != nil])
    }

    @objc func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.pending == nil, let vc = self.bridge?.viewController,
                  let anchor = vc.view.window, let nonce = call.getString("nonce"), !nonce.isEmpty else {
                call.reject("Sign in", "credential")
                return
            }
            switch call.getString("provider") {
            case "apple":
                let request = ASAuthorizationAppleIDProvider().createRequest()
                request.nonce = nonce
                // Kimlik için e-posta veya gerçek ad istemiyoruz.
                let controller = ASAuthorizationController(authorizationRequests: [request])
                self.pending = call
                self.window = anchor
                controller.delegate = self
                controller.presentationContextProvider = self
                controller.performRequests()
            case "google":
                guard let id = self.googleID, let webID = call.getString("clientId"),
                      webID.hasSuffix(".apps.googleusercontent.com") else {
                    call.reject("Google", "disabled")
                    return
                }
                self.pending = call
                GIDSignIn.sharedInstance.configuration = GIDConfiguration(clientID: id, serverClientID: webID)
                GIDSignIn.sharedInstance.signIn(withPresenting: vc, hint: nil, additionalScopes: nil, nonce: nonce) { result, error in
                    self.pending = nil
                    guard let jwt = result?.user.idToken?.tokenString else {
                        let cancelled = (error as NSError?)?.code == GIDSignInError.canceled.rawValue
                        call.reject("Google", cancelled ? "cancel" : "credential")
                        return
                    }
                    call.resolve(["idToken": jwt])
                }
            default:
                call.reject("Sign in", "disabled")
            }
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return window ?? ASPresentationAnchor()
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization auth: ASAuthorization) {
        defer { pending = nil; window = nil }
        guard let credential = auth.credential as? ASAuthorizationAppleIDCredential,
              let data = credential.identityToken, let jwt = String(data: data, encoding: .utf8) else {
            pending?.reject("Apple", "credential")
            return
        }
        let code = credential.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        pending?.resolve(["idToken": jwt, "code": code])
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        defer { pending = nil; window = nil }
        let cancelled = (error as NSError).code == ASAuthorizationError.canceled.rawValue
        pending?.reject("Apple", cancelled ? "cancel" : "credential")
    }

    @objc func signOut(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            GIDSignIn.sharedInstance.signOut()
            call.resolve()
        }
    }
}
