import { chromium } from 'playwright'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
const dir = '.agents/scratch/frames-1406'
const frames = readdirSync(dir)
  .filter((f) => parseFloat(f) > 35755 && parseFloat(f) < 36220)
  .sort()
if (!frames.length) throw Error('Missing frames from 14-06-34')
const server = await createServer({ server: { host: '127.0.0.1', port: 5278 } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 845 } })
  await p.goto(new URL('tests/genie.html', server.resolvedUrls.local[0]).href)
  await p.waitForFunction(() => !!window.renderAt)
  const measurements = [],
    clips = []
  for (const f of frames) {
    const time = parseFloat(f) - 35878.333
    await p.evaluate((t) => window.renderAt(t), time)
    const render = await p.screenshot()
    if (process.env.REPORT) {
      await p.evaluate((t) => window.renderAt(t, true), time)
      await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
      const visual = await p.screenshot({ type: 'jpeg', quality: 92 })
      clips.push({
        time,
        reference: readFileSync(dir + '/' + f).toString('base64'),
        mask: render.toString('base64'),
        visual: visual.toString('base64'),
      })
    }
    const data = await p.evaluate(
      async (images) => {
        return Promise.all(
          images.map(async (enc, i) => {
            const im = new Image()
            im.src = 'data:image/png;base64,' + enc
            await im.decode()
            const canvas = document.createElement('canvas')
            canvas.width = 390
            canvas.height = 845
            const ctx = canvas.getContext('2d')
            ctx.drawImage(im, 0, 0, 390, 845)
            const pix = ctx.getImageData(0, 0, 390, 845).data
            const rows = []
            for (let y = 114; y < 833; y++) {
              let l = 390,
                r = 0
              for (let x = 0; x < 390; x++) {
                let a = (390 * y + x) * 4
                if (Math.max(pix[a], pix[a + 1], pix[a + 2]) < (i ? 128 : 59)) {
                  l = Math.min(x, l)
                  r = x
                }
              }
              if (r - l > 8) rows.push([y, l, r + 1])
            }
            if (!rows.length) return []
            const min = rows[0][0],
              max = rows.at(-1)[0] + 1
            return [
              min,
              max,
              ...[0.1, 0.25, 0.5, 0.75, 0.9].flatMap((t) => {
                const region = rows.filter(([y]) => Math.abs(y - min - (max - min) * t) < 3)
                return region.length
                  ? [Math.min(...region.map((r) => r[1])), Math.max(...region.map((r) => r[2]))]
                  : [0, 0]
              }),
            ]
          }),
        )
      },
      [readFileSync(dir + '/' + f).toString('base64'), render.toString('base64')],
    )
    const [ref, sim] = data
    if (ref.length && sim.length) {
      measurements.push({ time, ref, sim })
      if (process.env.DETAIL) console.log(Math.round(time), ref.join(' '), '  |  ', sim.join(' '))
    }
  }
  for (const [name, sequence] of [
    ['launch', measurements.filter((m) => m.time < -26)],
    ['return', measurements.filter((m) => m.time >= 0)],
  ]) {
    const error = sequence.map(({ ref, sim }) => ref.map((r, i) => Math.abs(r - sim[i])))
    const means = error[0].map((_, i) => error.reduce((s, e) => s + e[i], 0) / error.length)
    console.log(
      name,
      sequence.length,
      'frames. Mean absolute pixel error for top, bottom, then left/right at 10,25,50,75,90 percent of height',
      means.map((x) => x.toFixed(1)).join(' '),
      'mean',
      (means.reduce((s, e) => s + e, 0) / means.length).toFixed(2),
    )
  }
  if (process.env.REPORT)
    writeFileSync(
      process.env.REPORT,
      readFileSync('tests/comparison.template.html', 'utf8').replace(
        '/*FRAMES*/[]',
        JSON.stringify(clips),
      ),
    )
} finally {
  await browser.close()
  await server.close()
}
