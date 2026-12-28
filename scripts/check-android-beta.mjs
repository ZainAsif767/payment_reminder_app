import { loadEnv } from 'vite'

const env = loadEnv('mobile', process.cwd())
const client = env.VITE_GOOGLE_WEB_CLIENT_ID ?? ''
if (
  !env.VITE_FIREBASE_APIKEY ||
  !env.VITE_FIREBASE_APP_ID ||
  !env.VITE_FIREBASE_AUTH_DOMAIN ||
  !env.VITE_FIREBASE_PROJECT_ID ||
  !/^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(client) ||
  client.split('-')[0] !== env.VITE_FIREBASE_MESSAGING_SENDER_ID
) {
  throw new Error('Set the Firebase web configuration and matching Google web client ID in .env.mobile.local.')
}
