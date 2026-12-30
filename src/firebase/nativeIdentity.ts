import { registerPlugin, Capacitor } from '@capacitor/core'
import { signInWithCredential, signOut, GoogleAuthProvider, OAuthProvider, type Auth } from 'firebase/auth'
const web = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID
const ios = import.meta.env.VITE_GOOGLE_IOS_CLIENT_ID
const identity = registerPlugin<{
  google(options: { web: string; ios?: string }): Promise<{ idToken: string }>
  apple(): Promise<{ idToken: string; rawNonce: string }>
  appleAccess(options: { user: string }): Promise<{ revoked: boolean }>
}>('Identity')
export const appleEnabled =
  Capacitor.getPlatform() === 'ios' && import.meta.env.VITE_APPLE_SIGN_IN === 'true'
export const googleEnabled =
  !Capacitor.isNativePlatform() ||
  Boolean(web && (Capacitor.getPlatform() !== 'ios' || (ios && appleEnabled)))

export async function checkAppleAccess(auth: Auth) {
  const user = auth.currentUser
  if (!appleEnabled || !user) return
  const apple = user.providerData.find(provider => provider.providerId === 'apple.com')
  if (!apple || (await user.getIdTokenResult()).signInProvider !== 'apple.com') return
  const { revoked } = await identity.appleAccess({ user: apple.uid })
  if (revoked && auth.currentUser === user) await signOut(auth)
}

export async function deviceLogin(auth: Auth, apple: boolean) {
  const credential = apple
    ? new OAuthProvider('apple.com').credential(await identity.apple())
    : GoogleAuthProvider.credential((await identity.google({ web, ios })).idToken)
  await signInWithCredential(auth, credential)
}
