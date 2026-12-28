import { registerPlugin, Capacitor } from '@capacitor/core'
import { signInWithCredential, GoogleAuthProvider, OAuthProvider, type Auth } from 'firebase/auth'
const web = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID
const ios = import.meta.env.VITE_GOOGLE_IOS_CLIENT_ID
const identity = registerPlugin<{
  google(options: { web: string; ios?: string }): Promise<{ idToken: string }>
  apple(): Promise<{ idToken: string; rawNonce: string }>
}>('Identity')
export const appleEnabled =
  Capacitor.getPlatform() === 'ios' && import.meta.env.VITE_APPLE_SIGN_IN === 'true'
export const googleEnabled =
  !Capacitor.isNativePlatform() ||
  Boolean(web && (Capacitor.getPlatform() !== 'ios' || (ios && appleEnabled)))
export async function deviceLogin(auth: Auth, apple: boolean) {
  const credential = apple
    ? new OAuthProvider('apple.com').credential(await identity.apple())
    : GoogleAuthProvider.credential((await identity.google({ web, ios })).idToken)
  await signInWithCredential(auth, credential)
}
