import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const server = await createServer({ server: { host: '127.0.0.1', port: 5251, hmr: false, watch: null } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(server.resolvedUrls.local[0] + '?playground=launch', { waitUntil: 'networkidle' })
  const names = await page.locator('nav .library button:not([data-glass])').allTextContents()
  assert.equal(names.length, 27)
  const choose = async (name) => page.locator('nav').getByRole('button', { name, exact: true }).click()
  const button = (name) => page.getByRole('button', { name, exact: true })
  const seek = async (value) => {
    await page.getByRole('slider', { name: 'Scrub animation' }).evaluate((el, value) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, value)
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  }
  const layout = () =>
    page.evaluate(() => {
      const selectors = [
        '.example-workspace',
        '.ios-layer',
        '.ios-photo',
        '.ios-toolbar',
        '.ios-files',
        '.ios-group',
        '.ios-controls',
        '.ios-app-card',
        '.ios-levels',
        '.ios-media',
        '.ios-composer',
        '.m27-expand-box',
        '.m27-expand-content',
        '.m27-expand-trigger',
        '.workspace-content',
        '.workspace-card>button',
        '.m27-warp',
        '.m27-clip',
        '.project',
        '.m27-glass-drop',
        '.m27-glass-ball',
        '.m27-search-reveal',
        '.m27-search-reveal-form',
        '.m27-switch-thumb',
        '.sample-panel',
        '.sheet-surface',
        '.input-panel',
        '.action-dock',
        '.tab-indicator',
        '.swipe-row',
        '.notification-surface',
        '.overview-card',
        '.window-card',
        '.cover',
        '.sample-menubar',
        '.press-target',
        '.toast-surface',
      ]
      return Object.fromEntries(
        selectors.map((selector) => [
          selector,
          [...document.querySelectorAll(selector)]
            .filter((e) => e.closest('.example-workspace'))
            .map((e) => [e.offsetWidth, e.offsetHeight]),
        ]),
      )
    })
  for (const profile of ['Wide', 'Compact']) {
    await button(profile).click()
    for (const name of names) {
      await choose(name)
      await seek(0.08)
      const initial = await layout()
      for (const value of [0.27, 0.5, 0.83, 1, 0]) {
        await seek(value)
        const current = await layout()
        for (const key of Object.keys(initial)) {
          assert.deepEqual(current[key], initial[key], `${profile}, ${name}, ${key} at ${value}`)
        }
      }
    }
  }
  await button('Wide').click()
  await choose('Button expand')
  await button('Next wallpaper').click()
  await button('Download').click()
  await button('Close download').waitFor({ state: 'visible' })
  await page.keyboard.press('Escape')
  await page.waitForFunction(
    () => document.querySelector('.m27-expand-trigger').getAttribute('aria-expanded') === 'false',
  )
  await page.waitForFunction(
    () => document.querySelector('.m27-expand-host').getAttribute('aria-hidden') === 'true',
  )
  await button('Download').click()
  await page.getByRole('button', { name: /^HD / }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), button('Save PNG').click()])
  assert.equal(download.suggestedFilename(), 'blue-hour-1280.png')
  await button('Close download').click()
  await choose('Genie open')
  for (const edge of ['top', 'bottom']) {
    await button(edge).click()
    await seek(0.18)
    const sample = await page.locator('.m27-warp').evaluate((el) => ({
      path: el.style.clipPath,
      matrix: new DOMMatrixReadOnly(getComputedStyle(el).transform).toJSON(),
      scale: +document.querySelector('feDisplacementMap').getAttribute('scale'),
    }))
    assert.match(sample.path, /^path/)
    assert.equal(sample.matrix.b, 0)
    assert.equal(sample.matrix.c, 0)
    assert.ok(sample.scale > 100)
    await seek(0)
  }
  await button('Open Review board').click()
  await page.waitForFunction(() => document.querySelector('.transport input').valueAsNumber === 1)
  await button('Close project').click()
  await page.waitForFunction(() => document.querySelector('.transport input').valueAsNumber === 0)
  assert.equal(
    await page
      .locator('[data-source]')
      .last()
      .evaluate((el) => el.inert),
    false,
  )
  await button('Open Studio archive').click()
  await page.waitForFunction(() => document.querySelector('.transport input').valueAsNumber === 1)
  assert.equal(await page.locator('.project h2').innerText(), 'Studio archive')
  const projectDimensions = await page
    .locator('.project')
    .evaluate((e) => [e.offsetWidth, e.offsetHeight])
  await page.getByRole('button', { name: 'Close project', exact: true }).click()
  await page.waitForFunction(() => document.querySelector('.transport input').valueAsNumber === 0)
  assert.deepEqual(
    await page.locator('.project').evaluate((e) => [e.offsetWidth, e.offsetHeight]),
    projectDimensions,
  )
  assert.equal(await page.locator('.m27-layer-fixed').evaluate((e) => e.inert), true)
  // Two-pixel lift, slow cancellation, short flick and deliberate pull.
  const untilRest = async (v) =>
    page.waitForFunction(
      (value) =>
        document.querySelector('.transport input').valueAsNumber === value &&
        document.querySelector('.play').ariaLabel === 'Play',
      v,
      { timeout: 3000 },
    )
  await button('Open Field notes').click()
  await untilRest(1)
  const bounds = await page.locator('.example-workspace').boundingBox()
  const x = bounds.x + bounds.width / 2,
    bottom = bounds.y + bounds.height - 15
  const hold = async (px) => {
    await page.mouse.move(x, bottom - px)
    await page.waitForTimeout(240)
    return (await page.locator('.m27-warp').boundingBox()).width
  }
  await page.mouse.move(x, bottom)
  await page.mouse.down()
  const small = await hold(2),
    larger = await hold(16)
  assert.ok(small < bounds.width && larger < small)
  await hold(2)
  await page.mouse.up()
  await untilRest(1)
  await page.mouse.move(x, bottom)
  await page.mouse.down()
  await hold(bounds.height * 0.14)
  await page.mouse.up()
  await untilRest(0)
  await button('Open Field notes').click()
  await untilRest(1)
  await page.mouse.move(x, bottom)
  await page.mouse.down()
  await page.mouse.move(x, bottom - 18)
  await page.mouse.up()
  await untilRest(0)
  // Interrupt a launch and release a fast upward swipe.
  await button('Open Field notes').click()
  const box = await page.locator('.example-workspace').boundingBox()
  await page.waitForTimeout(90)
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.96)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.63, { steps: 3 })
  await page.mouse.up()
  await page.waitForFunction(() => document.querySelector('.transport input').valueAsNumber === 0)
  await choose('Search reveal')
  await button('Pull down to reveal').click()
  await page.waitForFunction(() => document.querySelector('.transport input').valueAsNumber === 1)
  const input = page.getByRole('textbox', { name: 'Find anything...' })
  await input.fill('Review')
  assert.equal(await page.locator('.m27-search-reveal-results .sample-row').count(), 1)
  await input.press('Escape')
  await page.waitForFunction(() => document.querySelector('.transport input').valueAsNumber === 0)
  await choose('Glass drop')
  await button('Pull down to reveal').click()
  await button('thinking').click()
  await button('answer').click()
  await page.locator('.m27-assistant-reply').waitFor({ state: 'visible' })
  await page.waitForTimeout(600)
  assert.match(await page.locator('.m27-assistant-reply').innerText(), /three recent projects/)
  await choose('Toggle')
  const toggle = page.getByRole('switch', { name: 'Enable notifications' })
  await toggle.focus()
  await toggle.press('Space')
  assert.equal(await toggle.getAttribute('aria-checked'), 'true')
  await choose('Quick controls')
  await untilRest(1)
  await button('Wi-Fi').click()
  assert.equal(await button('Wi-Fi').getAttribute('aria-pressed'), 'false')
  await choose('Tab indicator')
  await button('Flagged').click()
  assert.equal(await page.locator('.ios-letter').count(), 2)
  await choose('Swipe actions')
  await page.locator('.swipe-row button').click()
  await untilRest(1)
  await button('Archive').click()
  await button('Undo').click()
  assert.equal(await page.locator('.ios-letter').count(), 4)
  await choose('Alert')
  await untilRest(1)
  await button('Delete').click()
  await button('Undo').click()
  await choose('Input panel')
  await page.getByRole('textbox', { name: 'Message draft' }).click()
  await untilRest(1)
  await button('H').click()
  await button('I').click()
  await button('Send preview message').click()
  assert.equal(await page.locator('.ios-thread .sent').last().innerText(), 'Hi')
  await choose('Navigation push')
  await button('Notifications').click()
  await untilRest(1)
  await button('Settings').click()
  await untilRest(0)
  await choose('Cover reveal')
  await page.locator('.ios-cover').click()
  await untilRest(1)
  await button('Lock').click()
  await untilRest(0)
  await choose('Toast')
  await button('Add to album').click()
  await untilRest(1)
  await button('Undo').click()
  await untilRest(0)
  assert.match(await page.locator('.photo-title').innerText(), /Recents/)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Browse library', exact: true }).click()
  await choose('Sheet')
  await button('Play').click()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.goto(new URL('/tests/components.html', server.resolvedUrls.local[0]).href)
  await button('Get file').click()
  const file = page.getByRole('dialog', { name: 'Download file' })
  await file.waitFor({ state: 'visible' })
  await page.waitForFunction(() =>
    document.querySelector('dialog.m27-expand-host .m27-expand-mask').style.clipPath.startsWith('path'),
  )
  await page.keyboard.press('Escape')
  await file.waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Get file')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await button('Get file').click()
  await button('Cancel download').click()
  await file.waitFor({ state: 'hidden' })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('button', { name: 'Open dialog' }).click()
  await page.getByRole('dialog', { name: 'Confirm' }).waitFor({ state: 'visible' })
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Done')
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'Confirm' }).waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Open dialog')
  await page.getByRole('button', { name: 'Open search' }).click()
  await page.waitForFunction(() => document.activeElement instanceof HTMLInputElement)
  await page.keyboard.press('Escape')
  await page.getByRole('textbox', { name: 'Search' }).waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Open search')
  await page.getByRole('button', { name: 'Toggle drawer' }).click()
  await page.getByRole('button', { name: 'Close drawer' }).click()
  await page.waitForFunction(() => document.querySelector('[data-testid="drawer"]').inert)
  assert.deepEqual(errors, [])
  console.log(
    '54 profile/preset combinations maintained identical layout dimensions. Short lifts, flicks, mid-flight gestures, search, assistant, controls, undo, navigation, lock screen, keyboard and mobile layout passed.',
  )
} finally {
  await browser?.close()
  await server.close()
}
