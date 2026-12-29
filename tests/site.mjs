import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { serveDist } from './serveDist.mjs'

const server = await serveDist(5119)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 920 } })
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = 'http://127.0.0.1:5119/'
  await page.addInitScript(() => {
    // Test audio rendering without needing a sound device or access to system audio.
    Object.defineProperty(window, 'OffscreenCanvas', { value: undefined })
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.getChannelData(0).some((v) => Math.abs(v) > 0.005))
        window.audibleLoops = (window.audibleLoops || 0) + 1
      return start.apply(this, args)
    }
  })
  await page.goto(url)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const slider = (name) => page.getByRole('slider', { name, exact: true })
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await page.evaluate(() => document.fonts.check('500 26px \"Inter Variable\"')))
  const screen = page.locator('.gp-frame .screen')
  const icons = screen.locator(
    '.home .gp-page[aria-hidden="false"] .app-icon img, .home .dock .app-icon img',
  )
  assert.equal(await icons.count(), 20)
  const images = await icons.evaluateAll(async (nodes) =>
    Promise.all(
      nodes.map(async (img) => {
        await img.decode()
        if (!img.naturalWidth || !img.offsetWidth) throw new Error('Missing app artwork')
        return img.currentSrc
      }),
    ),
  )
  assert.equal(new Set(images).size, 20)
  assert.equal(await screen.locator('.status-indicators image').count(), 3)
  assert.equal(await screen.locator('.wallpaper').count(), 1)
  const waitPhone = async (state) =>
    page.locator('.gp-frame .screen[data-state="' + state + '"]').waitFor()
  const state = () => screen.getAttribute('data-state')
  await screen.scrollIntoViewIfNeeded()
  let bounds = await screen.boundingBox()
  let x = bounds.x + bounds.width / 2
  let bottom = bounds.y + bounds.height * 0.96
  const warp = screen.locator('.m27-warp')
  const dock = screen.locator('.dock')
  const dockBox = await dock.boundingBox()
  const unit = bounds.width / 390
  assert.ok(Math.abs((dockBox.x - bounds.x) / unit - 12) < 1)
  assert.ok(Math.abs(dockBox.height / unit - 106) < 1)
  assert.ok(Math.abs((bounds.y + bounds.height - dockBox.y - dockBox.height) / unit - 13) < 1)
  assert.ok(Math.abs((await button('Open Phone').boundingBox()).width / unit - 63) < 1)
  await page.waitForFunction(() => {
    const lens = document.querySelector('.gp-frame .dock canvas')
    return lens.width > 320 && lens.getContext('2d').getImageData(50, 50, 1, 1).data[3] === 255
  })
  assert.equal(await screen.locator('.m27g-pages').count(), 0)
  // The pull zone and the panel use local phone coordinates even when
  // the homepage scales the device. Dragging must not launch an app.
  const clock = await screen.locator('.status span').boundingBox()
  assert.ok(Math.abs((clock.x + clock.width / 2 - bounds.x) / unit - 60) < 3)
  assert.ok(Math.abs((clock.y + clock.height / 2 - bounds.y) / unit - 30) < 2)
  await page.mouse.move(bounds.x + bounds.width * 0.84, bounds.y + 30 * unit)
  await page.mouse.down()
  await page.mouse.move(x, bounds.y + 180 * unit, { steps: 5 })
  const panel = screen.getByRole('dialog', { name: 'Control Center' })
  await panel.waitFor()
  await page.mouse.up()
  await button('Wi-Fi').click()
  assert.equal(await button('Wi-Fi').getAttribute('aria-pressed'), 'false')
  await button('Connectivity').click()
  assert.equal(await button('Wi-Fi').getAttribute('aria-pressed'), 'false')
  await button('Favorites').click()
  await slider('Volume').press('End')
  assert.equal(await slider('Volume').inputValue(), '1')
  await slider('Brightness').press('Home')
  assert.ok(await screen.locator('.gp-dimmer').isVisible())
  await page.mouse.move(x, bottom)
  await page.mouse.down()
  await page.mouse.move(x, bottom - bounds.height * 0.4, { steps: 6 })
  await page.mouse.up()
  await panel.waitFor({ state: 'hidden' })
  assert.equal(await state(), 'home')
  await button('Open Control Center').click()
  await button('Camera').click()
  await panel.waitFor({ state: 'hidden' })
  await waitPhone('open')
  assert.equal(await screen.getAttribute('aria-label'), 'Camera')
  await button('Open Control Center').click()
  await panel.waitFor()
  await page.keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  assert.equal(await state(), 'open')
  await button('Close app').click()
  await waitPhone('home')
  // Catch an opening from a separate press, before it has filled the screen.
  await button('0.25×').click()
  await button('Try Genie').click()
  await screen.locator('feDisplacementMap').waitFor({ state: 'attached' })
  assert.equal(await state(), 'opening')
  bounds = await screen.boundingBox()
  x = bounds.x + bounds.width / 2
  bottom = bounds.y + bounds.height * 0.96
  await page.mouse.move(x, bottom)
  await page.mouse.down()
  await page.mouse.move(x - 3, bottom - 14)
  assert.equal(await state(), 'held')
  const caught = await warp.boundingBox()
  assert.ok(caught.width < bounds.width)
  assert.match(await warp.evaluate((el) => el.style.clipPath), /^path/)
  await page.mouse.move(x - 12, bottom - 90)
  assert.ok((await warp.boundingBox()).width < caught.width)
  const defocus = () =>
    screen.locator('.gp-scene').evaluate((el) => parseFloat(el.style.filter.slice(5)))
  assert.ok((await defocus()) > 1, 'caught app must defocus the icons behind it')
  assert.deepEqual(await warp.evaluate((el) => [el.offsetWidth, el.offsetHeight]), [402, 874])
  await page.mouse.up()
  await waitPhone('home')
  // A slow, short drag from the middle of the app should minimize it.
  await button('Open Calendar').click()
  await waitPhone('open')
  const middle = bounds.y + bounds.height / 2
  await page.mouse.move(x, middle)
  await page.mouse.down()
  await page.mouse.move(x, middle - 6)
  await waitPhone('held')
  await page.waitForTimeout(250)
  await page.mouse.up()
  await waitPhone('closing')
  assert.equal(await screen.locator('.home').evaluate((el) => el.inert), false)
  await button('Open Safari').click()
  await waitPhone('opening')
  assert.equal(await screen.getAttribute('aria-label'), 'Safari')
  assert.equal(await warp.count(), 2)
  // The outgoing layer cannot hold the next swipe or keep its blur alive.
  await page.mouse.move(x, bottom)
  await page.mouse.down()
  await page.mouse.move(x, bottom - 10)
  await waitPhone('held')
  await page.mouse.up()
  await waitPhone('closing')
  await button('Open Safari').click()
  await waitPhone('opening')
  await button('1×').click()
  await waitPhone('open')
  await button('Return to Home Screen').click()
  await waitPhone('home')
  assert.equal(await screen.locator('.gp-scene').evaluate((el) => getComputedStyle(el).filter), 'none')
  assert.equal(await screen.locator('.m27-layer, .m27-backdrop').count(), 0)
  assert.equal(
    await screen
      .locator('[data-app] .app-icon')
      .evaluateAll((nodes) => nodes.every((el) => !el.inert && el.style.opacity === '')),
    true,
  )
  // Widget returns keep the same live landmarks and never swap to an icon.
  for (const [name, selector] of [
    ['Weather', '.gw-sky strong'],
    ['Find My', '.gw-marker'],
  ]) {
    await button('Open ' + name + ' widget').click()
    await waitPhone('open')
    const landmark = await warp.locator(selector).first().elementHandle()
    await page.mouse.move(x, bottom)
    await page.mouse.down()
    await page.mouse.move(x, bottom - bounds.height * 0.32, { steps: 5 })
    await waitPhone('held')
    assert.ok(await landmark.evaluate((el) => el.isConnected))
    assert.equal(await warp.locator('.m27-icon').count(), 0)
    assert.ok((await warp.boundingBox()).width < bounds.width)
    await page.mouse.up()
    await waitPhone('closing')
    assert.equal(await warp.locator('.m27-icon').count(), 0)
    await waitPhone('home')
  }
  // Horizontal paging temporarily replaces Search in the same capsule.
  await page.mouse.move(x + bounds.width * 0.31, middle)
  await page.mouse.down()
  await page.mouse.move(x - bounds.width * 0.31, middle, { steps: 9 })
  await page.mouse.up()
  await slider('Home Screen page').waitFor()
  assert.equal(await screen.locator('.gp-search').count(), 0)
  assert.equal(await screen.locator('.gp-pages').getAttribute('data-page'), '1')
  await button('Open Utilities folder').click()
  const folder = screen.getByRole('dialog', { name: 'Utilities' })
  await folder.waitFor()
  await button('Open Calculator').click()
  await waitPhone('open')
  assert.equal(await screen.getAttribute('aria-label'), 'Calculator')
  await button('Close app').click()
  await waitPhone('home')
  await folder.waitFor()
  await page.mouse.click(x, bounds.y + bounds.height * 0.75)
  await screen.locator('.gp-folder-sheet').waitFor({ state: 'detached' })
  assert.ok(await button('Open Utilities folder').isVisible())
  await button('Search apps').click()
  const search = screen.getByRole('textbox', { name: 'Search apps' })
  await search.fill('Weather')
  await search.press('Enter')
  await waitPhone('open')
  assert.equal(await screen.getAttribute('aria-label'), 'Weather')
  await page.keyboard.press('Escape')
  await waitPhone('home')
  assert.equal(await screen.locator('.gp-pages').getAttribute('data-page'), '0')
  await button('Open Weather widget').focus()
  await page.keyboard.press('Enter')
  await waitPhone('open')
  await page.keyboard.press('Escape')
  await waitPhone('home')
  assert.ok(await button('Open Weather widget').evaluate((el) => document.activeElement === el))
  // Touch transfer to the screen must survive loss of implicit capture by a child.
  await page.setViewportSize({ width: 390, height: 844 })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await screen.scrollIntoViewIfNeeded()
  await button('Open Control Center').click()
  await button('Connectivity').click()
  assert.ok(await button('Satellite').isVisible())
  await page.keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  const gestureScroll = await page.evaluate(() => scrollY)
  const tile = await button('Open Phone').boundingBox()
  assert.ok(tile.y + tile.height < 844)
  const tx = tile.x + tile.width / 2,
    ty = tile.y + tile.height / 2
  await touch('touchStart', tx, ty)
  await page.waitForTimeout(70)
  await touch('touchMove', tx + 5, ty - 22)
  await touch('touchMove', tx + 10, ty - 60)
  await waitPhone('held')
  await touch('touchEnd')
  await waitPhone('home')
  await button('Open Photos').click()
  await waitPhone('open')
  const handle = await button('Return to Home Screen').boundingBox()
  const hx = handle.x + handle.width / 2,
    hy = handle.y + handle.height / 2
  await touch('touchStart', hx, hy)
  await touch('touchMove', hx, hy - 7)
  await page.waitForTimeout(220)
  await waitPhone('held')
  await touch('touchEnd')
  await waitPhone('home')
  assert.equal(await page.evaluate(() => scrollY), gestureScroll)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await page.setViewportSize({ width: 1360, height: 920 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await button('Open Safari').click()
  assert.equal(await state(), 'open')
  await button('Close app').click()
  assert.equal(await state(), 'home')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await button('Open Music').click()
  await waitPhone('open')
  await button('Play audio').click()
  await page.waitForFunction(() => window.audibleLoops === 1)
  await button('Next track').click()
  await page.waitForFunction(() => window.audibleLoops === 2)
  assert.equal(await page.locator('.m-tune strong').innerText(), 'Still Water')
  await button('Pause audio').click()
  await button('Previous track').click()
  await button('Track volume').click()
  await slider('Track level').press('End')
  await button('Volume controls').click()
  assert.equal(await slider('Preview volume').inputValue(), '1')
  await slider('Preview volume').press('ArrowLeft')
  await page.keyboard.press('Escape')
  assert.equal(await slider('Track level').inputValue(), '0.9375')
  await button('Close app').click()
  await waitPhone('home')
  await page.locator('.m-links').getByRole('link', { name: 'Components', exact: true }).click()
  await page.locator('.m-card').filter({ hasText: 'Volume slider' }).scrollIntoViewIfNeeded()
  await page.locator('.m-card .m27-volume input').waitFor()
  assert.equal(await page.locator('.m-card .m27-volume input').inputValue(), '0.9375')
  assert.ok(
    await page.locator('.m-icon .app-icon').evaluate((el) => el.offsetWidth > 0 && el.offsetHeight > 0),
  )
  assert.equal(await page.locator('.m-visual .g27-bg').count(), 0)
  await button('Open picture').click()
  await button('Close picture').click()
  await page.locator('.m-launched').waitFor({ state: 'hidden' })
  await page.keyboard.press('/')
  const input = page.getByLabel('Search components')
  assert.ok(await input.evaluate((el) => document.activeElement === el))
  await input.fill('volume')
  assert.equal(await page.locator('.m-card').count(), 1)
  await input.press('Escape')
  while (await page.locator('.m-more').count()) await page.locator('.m-more').click()
  assert.equal(await page.locator('.m-card-title').count(), 45)
  for (const width of [1024, 820, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    assert.ok(
      await page.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          Array.from(
            document.querySelectorAll('.m-head,.m-hero,.gp-frame,.m-card,.m-install,.m-blue,.m-menu'),
          ).every((el) => el.getBoundingClientRect().right <= innerWidth),
      ),
    )
  }
  await button('Navigation').click()
  await page.locator('.m-links').getByText('Liquid Glass').click()
  assert.equal(
    await page
      .locator('.m-filters [aria-pressed=true]')
      .innerText()
      .then((s) => s.startsWith('Liquid Glass')),
    true,
  )
  await page.locator('.m-card-title').filter({ hasText: 'Volume slider' }).click()
  await page.locator('.studio').waitFor()
  assert.ok(page.url().endsWith('?glass=volume'))
  assert.deepEqual(errors, [])
  console.log(
    'Control Center, folders, homepage Genie interrupts, touch and keyboard, reduced motion, audio, volume, search, 45 links, responsive layout and mobile navigation passed.',
  )
} finally {
  await browser.close()
  server.close()
}
