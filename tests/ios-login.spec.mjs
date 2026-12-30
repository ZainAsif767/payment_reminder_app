import { test, expect } from '@playwright/test'

test.use({ userAgent: 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148' })

test('iOS opens without a browser redirect and cancelling either provider leaves sign-in usable', async ({ page }) => {
  const redirects = []
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.pathname.includes('/auth/iframe')) redirects.push(url.pathname)
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort()
  })
  await page.addInitScript(() => {
    window.webkit = { messageHandlers: { bridge: {} } }
    window.calls = []
    window.Capacitor = {
      PluginHeaders: [{
        name: 'Identity',
        methods: ['apple', 'google'].map(name => ({ name, rtype: 'promise' })),
      }],
      async nativePromise(plugin, method, options) {
        window.calls.push({ plugin, method, options })
        throw new Error('Sign-in cancelled')
      },
    }
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  for (const name of ['Sign in with Apple', 'Continue with Google']) {
    await page.getByRole('button', { name }).click()
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled()
    await expect(page.getByText(/sign-in didn’t finish/i)).toHaveCount(0)
  }
  expect(await page.evaluate(() => window.calls)).toEqual([
    { plugin: 'Identity', method: 'apple' },
    { plugin: 'Identity', method: 'google', options: { web: 'web.test.invalid', ios: 'ios.test.invalid' } },
  ])
  expect(redirects).toEqual([])
})
