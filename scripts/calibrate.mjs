// Compile the measurement tools in a private directory. No reference rows,
// video, optimizer or model allocation enters the component's render path.
import ts from 'typescript'
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
const temp = mkdtempSync(join(tmpdir(), 'motion27-'))
try {
  writeFileSync(join(temp, 'package.json'), '{"type":"module"}')
  for (const name of ['reference', 'fit', 'oscillator', 'track', 'rect']) {
    const { outputText } = ts.transpileModule(readFileSync('src/' + name + '.ts', 'utf8'), {
      compilerOptions: { target: ts.ScriptTarget.ES2021, module: ts.ModuleKind.ESNext },
    })
    writeFileSync(join(temp, name + '.js'), outputText)
  }
  const load = (name) => import(pathToFileURL(join(temp, name + '.js')).href)
  const { referenceEvents, referenceSamples } = await load('reference')
  const { fitEvents } = await load('fit')
  const primary = referenceEvents.filter((e) => e.id.startsWith('sr1406-'))
  // The comparison video is labelled iOS 26. Only use the grid shape
  // observations where we lack a corresponding grid gesture in the capture.
  const grid = referenceEvents.filter((e) => e.position.startsWith('grid-'))
  const fit = fitEvents(primary)
  const median = (v) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)]
  const usable = primary.filter((e) => !fit.excluded.includes(e.id))
  function coefficients(events) {
    // Calculate a per-event median first, so longer recordings have no extra vote.
    const pool = { lag: [], pull: [], anchor: [], blur: [], dim: [], round: [] }
    for (const event of events.filter((e) => e.kind === 'open')) {
      const { icon } = event,
        side = icon.x + icon.width / 2 - 0.5
      const v = Object.fromEntries(Object.keys(pool).map((k) => [k, []]))
      for (const s of referenceSamples(event)) {
        const w = (s.right - s.left - icon.width) / (1 - icon.width)
        const h = (s.bottom - s.top - icon.height) / (1 - icon.height)
        if (s.clipped || w < 0.25 || w > 0.84 || h <= 0 || h >= w) continue
        v.lag.push((w - h) / ((1 - w) * h))
        const a = s.widths[1],
          b = s.widths[3]
        if (Math.abs(side) > 0.05 && Math.abs(a - b) > 0.025 && Math.min(a, b) > 0.5 * Math.max(a, b)) {
          v.anchor.push((s.centers[3] - s.centers[1]) / (a - b) / side)
          const shrink = Math.abs(a - b) / Math.max(a, b)
          v.pull.push(shrink / (Math.sqrt(w) * (1 - w)))
        }
        if (s.blur > 0) v.blur.push(s.blur / w ** 1.6)
        if (s.dim > 0) v.dim.push(s.dim / w)
        if (s.radiusTop > 0) v.round.push(s.radiusTop / (s.right - s.left))
      }
      for (const k in pool) if (v[k].length) pool[k].push(median(v[k]))
    }
    return Object.fromEntries(Object.entries(pool).map(([k, x]) => [k, median(x)]))
  }
  // Return from an outer icon. Align the lift by its first crossing of
  // half of the vertical travel, so a longer initial hold doesn't smear
  // the independent top and bottom trajectories.
  const { sampleSpring, clamp } = await load('oscillator')
  const { track } = await load('track')
  const returnSpring = {
    response: fit.close.response + fit.launch.response / 2,
    damping: fit.close.damping,
  }
  const outside = usable.filter(
    (e) => e.kind === 'close' && Math.abs(e.icon.x + e.icon.width / 2 - 0.5) > 0.25,
  )
  const curves = outside.map((e) => {
    const { icon: a } = e
    const rows = referenceSamples(e)
    const i = rows.findIndex((s) => s.top >= a.y / 2)
    const l = rows[i - 1],
      r = rows[i]
    const mid = l.t + ((r.t - l.t) * (a.y / 2 - l.top)) / (r.top - l.top)
    const gap = a.x < 0.5 ? a.x : 1 - a.x - a.width
    const curve = (fn) => track(rows.map((s) => [s.t, clamp(fn(s))]))
    return {
      mid,
      f: [
        curve((s) => (s.right - s.left - a.width) / (1 - a.width)),
        curve((s) => (s.bottom - s.top - a.height) / (1 - a.height)),
        curve((s) => 1 - s.top / a.y),
        curve((s) => 1 - (a.x < 0.5 ? s.left : 1 - s.right) / gap),
        curve((s) => 1 - s.widths[3] / Math.max(0.001, s.widths[1])),
        curve((s) => 1 - (s.icon ?? 0)),
      ],
    }
  })
  const center = median(curves.map((c) => c.mid))
  const edgeReturn = [[1, 1, 1, 1, 1, 0, 1]]
  const frame = median(
    outside.map((e) => {
      const rows = referenceSamples(e)
      return median(rows.slice(1).map((s, i) => s.t - rows[i].t))
    }),
  )
  for (let t = frame; t < center * 3; t += frame) {
    const values = curves[0].f.map((_, i) => median(curves.map((c) => c.f[i]((t * c.mid) / center))))
    const progress = 1 - sampleSpring(t, returnSpring).position
    const last = edgeReturn.at(-1)
    // Reject a second increase from overlapping icons after landing.
    for (const i of [0, 1, 2, 3, 5]) values[i] = Math.min(last[i + 1], values[i])
    if (values[5] < 0.12) values[5] = 0
    if (values[5] > 0.88) values[5] = 1
    edgeReturn.push([progress, ...values])
  }
  edgeReturn.push([0, 0, 0, 0, 0, 0, 0])
  const profile = {
    // Smooth segmentation noise in frame time before mapping to progress.
    edgeReturn: edgeReturn
      .map((row, i, all) =>
        !i || i === all.length - 1
          ? row
          : row.map((value, k) => (!k ? value : (all[i - 1][k] + 2 * value + all[i + 1][k]) / 4)),
      )
      .reverse(),
    launch: fit.launch,
    close: fit.close,
    iconRadius: fit.iconRadius,
    windowRadius: fit.windowRadius,
    dock: coefficients(usable),
    grid: coefficients(grid),
  }
  const rounded = JSON.stringify(
    profile,
    (_, v) => {
      if (typeof v === 'number') {
        if (!Number.isFinite(v)) throw Error('missing calibration')
        return +v.toFixed(5)
      }
      return v
    },
    2,
  )
  const file = 'src/calibration.ts',
    out =
      '// Generated by npm run calibrate from measured geometry.\nexport const calibration = ' +
      rounded +
      ' as const\n'
  if (process.argv.includes('--check')) {
    if (readFileSync(file, 'utf8') !== out) throw Error('Run npm run calibrate')
  } else if (!existsSync(file) || readFileSync(file, 'utf8') !== out) writeFileSync(file, out)
  console.log({
    events: primary.length,
    accepted: usable.length,
    excluded: fit.excluded,
    grid: grid.length,
    launchRms: fit.launchError,
    closeRms: fit.closeError,
  })
} finally {
  rmSync(temp, { recursive: true, force: true })
}
