import { test, expect } from '@playwright/test'

test('Android Google sign-in gives recovery guidance and cancels quietly', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.route('**/*', (route) =>
    new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
  )
  await page.addInitScript(() => {
    window.androidBridge = {}
    const errors = ['GOOGLE_NO_ACCOUNT', 'GOOGLE_UNAVAILABLE', 'GOOGLE_CANCELLED']
    window.Capacitor = {
      PluginHeaders: [{ name: 'Identity', methods: [{ name: 'google', rtype: 'promise' }] }],
      async nativePromise(plugin, method) {
        if (plugin === 'Identity' && method === 'google') {
          throw Object.assign(new Error('Google sign-in'), { code: errors.shift() })
        }
      },
    }
  })
  await page.goto('/signin')
  const google = page.getByRole('button', { name: 'Continue with Google' })
  const alert = page.getByRole('alert')
  await google.click()
  await expect(alert).toContainText('Add a Google account')
  await google.click()
  await expect(alert).toContainText('Google Play services')
  await google.click()
  await expect(alert).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Sign in with Apple' })).toHaveCount(0)
})
