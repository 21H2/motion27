import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 5247 } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.setDefaultTimeout(4500)
  await page.goto(new URL('/reference-studio.html', server.resolvedUrls.local[0]).href, { waitUntil: 'networkidle' })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const select = async (name) => page.locator('nav').getByText(name, { exact: true }).click()
  const play = () => page.locator('.play').click()
  const end = async (v = 1) =>
    page.waitForFunction(
      (v) =>
        document.querySelector('.transport input').valueAsNumber === v &&
        document.querySelector('.play').ariaLabel === 'Play',
      v,
    )
  const scrub = async (position) => {
    await page.locator('.transport input').evaluate((element, value) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(element, value)
      element.dispatchEvent(new Event('input', { bubbles: true }))
    }, position)
  }
  const dockIcon = page.locator('.dock button[aria-label="Music"] > span')
  await scrub(0.24)
  const clip = page.locator('.m27-clip[data-dock]')
  await clip.waitFor()
  const warp = page.locator('.m27-warp')
  assert.match(await warp.evaluate((el) => el.style.clipPath), /^path/)
  assert.match(await warp.evaluate((el) => el.style.filter), /bend/)
  assert.equal(await warp.evaluate((el) => getComputedStyle(el).transform), 'none')
  assert.ok(
    await page.locator('feDisplacementMap').evaluate((el) => Number(el.getAttribute('scale')) > 25),
  )
  assert.match(await page.locator('.home').evaluate((el) => el.parentElement.style.filter), /blur/)
  assert.equal(await dockIcon.evaluate((el) => el.style.opacity), '0')
  const boxAtLaunch = await clip.boundingBox()
  await scrub(1)
  await scrub(0.24)
  assert.deepEqual(await clip.boundingBox(), boxAtLaunch)
  await scrub(0)
  assert.equal(await dockIcon.evaluate((el) => el.style.opacity), '')
  await select('App Close')
  await scrub(0.28)
  assert.ok(await page.locator('.home').evaluate((el) => Number(el.style.scale) < 0.98))
  assert.ok(await page.locator('.wallpaper').evaluate((el) => Number(el.parentElement.style.scale) > 1))
  await select('App Launch')
  await page.locator('.apps').getByText('Mail', { exact: true }).click()
  await end()
  assert.equal(await page.locator('.appPage h2').innerText(), 'Mail')
  const swipe = async (y0, y1, x = 0.5) => {
    const r = await page.locator('.screen').boundingBox()
    const a = r.x + x * r.width
    await page.mouse.move(a, r.y + y0 * r.height)
    await page.mouse.down()
    await page.mouse.move(a, r.y + y1 * r.height, { steps: 12 })
    await page.mouse.up()
  }
  await swipe(0.98, 0.46)
  await end(0)
  await page.locator('.dock button[aria-label="Safari"]').click()
  await end()
  const r = await page.locator('.screen').boundingBox()
  const point = (x, y) => page.mouse.move(r.x + x * r.width, r.y + y * r.height)
  await point(0.5, 0.99)
  await page.mouse.down()
  await point(0.68, 0.91)
  await page.waitForTimeout(360)
  const held = await warp.boundingBox()
  assert.ok(held.width < r.width && held.x + held.width / 2 > r.x + r.width * 0.55)
  await point(0.5, 0.99)
  await page.mouse.up()
  await end()
  await page.locator('.speed select').selectOption('0.25')
  await swipe(0.97, 0.48)
  await page.waitForTimeout(230)
  const music = await page.locator('.dock button[aria-label="Music"]').boundingBox()
  await page.mouse.click(music.x + music.width / 2, music.y + music.height / 2)
  await page.waitForFunction(() => document.querySelectorAll('.m27-warp').length === 2)
  await end()
  await page.waitForFunction(() => document.querySelectorAll('.m27-warp').length === 1)
  await page.locator('.speed select').selectOption('1')
  await swipe(0.98, 0.4)
  await end(0)
  await page.locator('.speed select').selectOption('0.25')
  await play()
  await page.waitForTimeout(200)
  await play()
  const t = await page.locator('.transport input').inputValue()
  assert.ok(+t > 0 && +t < 1)
  await page.waitForTimeout(160)
  assert.equal(await page.locator('.transport input').inputValue(), t)
  await page.locator('.speed select').selectOption('1')
  await play()
  await end()
  await select('Spotlight Search')
  await swipe(0.02, 0.36)
  await end()
  await page.getByPlaceholder('Search or Ask').fill('Notes')
  await page.keyboard.press('Enter')
  await page.locator('.result h2').waitFor()
  await page.locator('.result').click()
  await page.keyboard.press('Escape')
  await end(0)
  await button('iPad').click()
  await select('Siri AI')
  await swipe(0.01, 0.38, 0.73)
  await end()
  await page.locator('.m27-drop').waitFor()
  assert.match(await page.locator('.m27-cut').evaluate((el) => getComputedStyle(el).clipPath), /^path/)
  await page.locator('.m27-lens [inert]').waitFor()
  await button('thinking').click()
  await button('answer').click()
  await page.waitForTimeout(550)
  assert.ok(
    await page.locator('.m27-answer').evaluate((el) => Number(getComputedStyle(el).opacity) > 0.95),
  )
  await page.getByRole('switch', { name: 'Reduce motion' }).click()
  const names = await page.locator('nav .library button').allTextContents()
  assert.equal(names.length, 20)
  let cases = 0
  for (const device of ['iPhone', 'iPad']) {
    await button(device).click()
    for (const name of names) {
      if (
        (device === 'iPhone' && ['Dock', 'Window Resize', 'Menu Bar'].includes(name)) ||
        (device === 'iPad' && name === 'Dynamic Island')
      )
        continue
      await select(name)
      await play()
      await end()
      assert.equal(await page.locator('h1').innerText(), name)
      await play()
      await end(0)
      cases++
    }
  }
  await button('View code').click()
  assert.match(await page.locator('pre').innerText(), /@mushe\/motion27/)
  await button('Close').click()
  await button('Documentation').click()
  await page.getByText('Read the motion audit').click()
  await page.locator('.audit table').first().waitFor()
  await button('Close').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await button('iPhone').click()
  await button('Browse library').click()
  await select('App Launch')
  const box = await page.locator('.hardware').boundingBox()
  assert.ok(box.x >= 0 && box.x + box.width <= 390 && box.y + box.height < 844)
  assert.deepEqual(errors, [])
  console.log(
    cases +
      ' device/transition combinations, drag, search, Siri, pause, docs, code and mobile layout passed.',
  )
} finally {
  await browser?.close()
  await server.close()
}
