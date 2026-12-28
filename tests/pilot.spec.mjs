import { test, expect } from '@playwright/test'
test('schedule, share, receive, forecast, refresh and delete in the emulators', async ({ page: p }) => {
  if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST)
    throw Error('Run npm run test:pilot')
  await p.route('**/*', (route) => {
    const host = new URL(route.request().url()).hostname
    return host === '127.0.0.1' || host === 'localhost' ? route.continue() : route.abort()
  })
  const email = 'test-' + Date.now() + '@example.test'
  const base = ''
  const click = async (name) => p.getByRole('button', { name, exact: true }).last().click()
  const fill = (name, val) => p.locator('[name="' + name + '"]').fill(val)
  const dialog = () => p.locator('dialog').waitFor({ state: 'hidden' })
  p.setDefaultTimeout(8500)

  await p.goto(base + '/signup')
  await fill('name', 'Sample')
  await fill('email', email)
  await fill('password', crypto.randomUUID())
  await p.locator('form .primary').click()
  await click('Add payment')
  await fill('title', 'Monthly lease')
  await fill('amount', '400')
  await p.getByLabel('Repeat').selectOption('monthly')
  await fill('count', '4')
  await p.getByLabel('Remind me before renewal').check()
  await fill('lead', '2')
  await click('Add payment')
  await dialog()
  await p.getByRole('button', { name: 'Edit Monthly lease' }).nth(3).waitFor()
  await click('Add payment')
  await fill('title', 'Utilities')
  await fill('amount', '200')
  await p.getByLabel('Someone owes me a share').check()
  await fill('person', 'Alex')
  await fill('share', '100')
  await click('Add payment')
  await dialog()
  await click('People')
  await click('Receipts for Alex')
  await p.getByText('Shared confirmation', { exact: false }).first().click()
  await p.locator('dialog [name=email]').fill('alex@example.test')
  await click('Create private link')
  await p.getByText('Copy link').waitFor()
  await fill('credit', '42.5')
  await click('Record receipt')
  await dialog()
  await p.getByText('$57.50 outstanding').waitFor()
  await p.reload()
  await click('People')
  await p.getByText('$57.50 outstanding').waitFor()
  await click('Plan')
  await click('Set up my plan')
  await fill('cash', '1200')
  await fill('reserve', '300')
  await click('Save balance')
  await dialog()
  await click('Try a scenario')
  await p.locator('.trial select').first().selectOption({ index: 1 })
  await p.getByText('Ending $657.50').waitFor()
  await p.locator('.cash h3').getByText('$300').waitFor()
  await p.reload()
  await click('Plan')
  await p.locator('.cash h3').getByText('$300').waitFor()
  await p.locator('nav').getByText('Today').click()
  await p.getByRole('checkbox', { name: /Mark Utilities/ }).click()
  await click('Plan')
  await p.getByText('Refresh your balance').waitFor()

  await p.goto(base + '/delete-account')
  await fill('confirm', 'DELETE')
  await click('Permanently delete')
  await p.waitForURL('**/signin')

  await expect(p.getByRole('heading', { level: 1 })).toBeVisible()
})
test('mobile navigation and on-device bill scan', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/demo')
  const button = (name) => page.getByRole('button', { name, exact: true })
  await button('Plan').click()
  await button('Try a scenario').click()
  await expect(page.locator('.trial')).toBeVisible()
  await page.getByLabel(/Sara pays/).selectOption({ index: 3 })
  await expect(page.locator('.cash h3')).toContainText('3,000')
  await expect(page.locator('.cash')).toContainText('Home internet')
  await expect(page.locator('.timeline')).toContainText('45,000')
  await page.locator('nav').getByText('Today').click()
  await button('Add payment').click()
  const file = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1000
    canvas.height = 440
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 1000, 440)
    ctx.fillStyle = 'black'
    ctx.font = '44px Arial'
    ;['Power Company', 'Reference 543291', 'Total due PKR 1420.00', 'Due date 2027-04-23'].forEach(
      (line, i) => ctx.fillText(line, 60, 80 + i * 90),
    )
    return canvas.toDataURL()
  })
  await page.locator('input[type=file]').setInputFiles({
    name: 'example.png',
    mimeType: 'image/png',
    buffer: Buffer.from(file.split(',')[1], 'base64'),
  })
  await expect(page.locator('[name=amount]')).toHaveValue('1420.00', { timeout: 25000 })
  await expect(page.locator('[name=date]')).toHaveValue('2027-04-23')
  await expect(page.locator('[name=notes]')).toHaveValue('Reference 543291')
  await expect(page.locator('dialog [type=checkbox][required]')).not.toBeChecked()
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBeTruthy()
})
