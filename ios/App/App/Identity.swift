import GoogleSignIn
import AuthenticationServices
import Capacitor
import CryptoKit

@objc(Identity)
final class Identity: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    let identifier = "Identity"
    let jsName = "Identity"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "google", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "apple", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "appleAccess", returnType: CAPPluginReturnPromise)
    ]
    private var request: CAPPluginCall?
    private var nonce = ""

    @objc func google(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let client = call.getString("ios"), let web = call.getString("web"),
                  let presenter = self.bridge?.viewController,
                  let urls = Bundle.main.object(forInfoDictionaryKey: "CFBundleURLTypes") as? [[String: Any]],
                  urls.contains(where: { ($0["CFBundleURLSchemes"] as? [String])?.contains(client.split(separator: ".").reversed().joined(separator: ".")) == true }) else {
                call.reject("Missing native configuration")
                return
            }
            GIDSignIn.sharedInstance.configuration = GIDConfiguration(clientID: client, serverClientID: web)
            GIDSignIn.sharedInstance.signIn(withPresenting: presenter) { result, error in
                if let error = error as NSError?, error.domain == kGIDSignInErrorDomain,
                   error.code == GIDSignInError.canceled.rawValue {
                    call.reject("Sign-in cancelled")
                    return
                }
                guard let token = result?.user.idToken?.tokenString else {
                    call.reject("No credential")
                    return
                }
                call.resolve(["idToken": token])
                GIDSignIn.sharedInstance.signOut()
            }
        }
    }

    @objc func appleAccess(_ call: CAPPluginCall) {
        guard let id = call.getString("user"), !id.isEmpty else {
            call.reject("Missing Apple user")
            return
        }
        ASAuthorizationAppleIDProvider().getCredentialState(forUserID: id) { state, error in
            // A failed status lookup does not mean the user revoked access.
            call.resolve(["revoked": error == nil && (state == .revoked || state == .notFound)])
        }
    }

    @objc func apple(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.request == nil, self.bridge?.viewController?.view.window != nil else {
                call.reject("Busy")
                return
            }
            self.request = call
            self.nonce = UUID().uuidString + UUID().uuidString
            let login = ASAuthorizationAppleIDProvider().createRequest()
            login.requestedScopes = [.email, .fullName]
            login.nonce = SHA256.hash(data: Data(self.nonce.utf8)).map { String(format: "%02x", $0) }.joined()
            let controller = ASAuthorizationController(authorizationRequests: [login])
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization result: ASAuthorization) {
        defer { request = nil; nonce = "" }
        guard let credential = result.credential as? ASAuthorizationAppleIDCredential,
              let data = credential.identityToken, let token = String(data: data, encoding: .utf8) else {
            request?.reject("Missing credential")
            return
        }
        request?.resolve(["idToken": token, "rawNonce": nonce])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        request?.reject((error as? ASAuthorizationError)?.code == .canceled
                        ? "Sign-in cancelled" : "Sign in did not complete")
        request = nil
        nonce = ""
    }
}
