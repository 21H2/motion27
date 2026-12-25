import { chromium } from 'playwright'
// Profile the built demo. Use compositor draw events to distinguish actual draws from JS callbacks.
import { serveDist } from './serveDist.mjs'
const server = await serveDist(5121)
let browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 })
  await page.goto('http://127.0.0.1:5121/?playground=launch')
  await page.waitForSelector('.play')
  await page.getByRole('button', { name: 'Compact' }).click()
  const cdp = await page.context().newCDPSession(page)
  const ev = []
  cdp.on('Tracing.dataCollected', (p) => ev.push(...p.value))
  await cdp.send('Tracing.start', {
    categories:
      'devtools.timeline,cc,benchmark,blink.user_timing,disabled-by-default-devtools.timeline.frame',
    transferMode: 'ReportEvents',
  })
  const result = await page.evaluate(async () => {
    const music = document.querySelector('button[aria-label="Open Field notes"]'),
      screen = document.querySelector('.example-workspace'),
      r = screen.getBoundingClientRect()
    let start,
      step = 0,
      iter = 0,
      paint = 0,
      frames = [],
      last,
      prev
    function finger(type, y) {
      screen.dispatchEvent(
        new PointerEvent('pointer' + type, {
          isPrimary: true,
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: r.x + r.width * 0.51,
          clientY: r.y + r.height * y,
        }),
      )
    }
    screen.setPointerCapture = () => {}
    return new Promise((resolve, reject) => {
      function tick(t) {
        if (!step) {
          if (getComputedStyle(document.querySelector('.m27-layer-fixed')).visibility !== 'hidden')
            return reject(Error('did not return'))
          if (iter === 7) return resolve({ frames, paint })
          finger('down', 0.92)
          finger('up', 0.92)
          music.click()
          start = t
          step = 1
          iter++
          last = t
          performance.mark('start' + iter)
        }
        const dt = t - start
        if (dt >= 100 && step === 1) {
          finger('down', 0.992)
          step++
        }
        if (dt >= 116 && step === 2) {
          finger('move', 0.94)
          step++
        }
        if (dt >= 132 && step === 3) {
          finger('move', 0.865)
          finger('up', 0.865)
          step++
        }
        const el = document.querySelector('.m27-warp'),
          key = el?.style.cssText
        if (dt > 0 && dt < 450) {
          frames.push(t - last)
          if (prev !== key) paint++
        }
        last = t
        prev = key
        if (dt > 1050) step = 0
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
  })
  const end = new Promise((r) => cdp.once('Tracing.tracingComplete', r))
  await cdp.send('Tracing.end')
  await end
  const starts = ev.filter((e) => /^start[1-7]$/.test(e.name)).map((e) => e.ts)
  if (starts.length !== 7) throw Error('missing trace markers')
  const draws = ev
    .filter((e) => e.name === 'DrawFrame')
    .map((e) => e.ts)
    .sort((a, b) => a - b)
  const sequences = starts.map((t) =>
    draws.filter((x) => x >= t && x < t + 490000).map((x) => (x - t) / 1000),
  )
  if (sequences.some((s) => s.length < 2)) throw Error('missing compositor samples')
  if (process.env.DETAIL) console.log(sequences.map((s) => s.filter((v, i) => i && v - s[i - 1] > 25)))
  const gaps = sequences.flatMap((s) => s.slice(1).map((x, i) => x - s[i])).sort((a, b) => a - b)
  const round = (n) => Number(n.toFixed(2))
  console.log({
    callbacks: result.frames.length,
    changedPoses: result.paint,
    firstDrawMs: sequences.map((s) => round(s[0])),
    intervals: gaps.length,
    drawsPerSecond: round((1000 * gaps.length) / gaps.reduce((a, b) => a + b, 0)),
    p95Ms: round(gaps[Math.floor((gaps.length - 1) * 0.95)]),
    maxMs: round(gaps.at(-1)),
    gapsOver25Ms: gaps.filter((x) => x > 25).length,
    droppedEventsDuringReplay: ev.filter(
      (e) => e.name === 'DroppedFrame' && starts.some((t) => e.ts >= t && e.ts < t + 490000),
    ).length,
  })
} finally {
  await browser.close()
  server.close()
}
