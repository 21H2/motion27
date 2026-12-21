import {
  referenceEvents,
  referenceSamples,
  type ReferenceEvent,
  type ReferenceSample,
} from './reference.js'
import { clamp, mix, sampleSpring, type Spring } from './oscillator.js'
import { isDockSource } from './rect.js'
import { track } from './track.js'

// Derives the launch and close motion from the measured reference events in
// reference.ts. Nothing here is tuned by hand: the springs are least-squares
// fits to the measured width progress, and every geometry and backdrop curve
// is a binned average of the measurements, mapped onto spring progress. The
// numbers below are structural (bin counts, search windows, classification
// limits), not motion coefficients.

// A close whose centre leaves the screen-to-icon line by more than this many
// screen widths followed the finger sideways. Same rule as gen_reference.py.
const curvedLimit = 0.2
// Progress bins per curve.
const bins = 10
// Rows within this much progress of an endpoint are treated as at rest.
const rest = 0.01
// The spring may start up to this many frames before the first changed frame.
const leadFrames = 4
// An event whose spring error is this many times the median event's error is
// not a plain launch or close (for example a launch interrupted by a close).
const outlierRatio = 3
// Optimizer iterations (alternating time shift and spring refinements).
const rounds = 3
const simplexSteps = 40

export type Kind = 'open' | 'close'
type Features = (side: number, vertical: number) => number[]
type Curve = (p: number, side: number, vertical: number) => number

export type GeometryModel = {
  width: Curve
  height: Curve
  dx: Curve
  dy: Curve
  lean: Curve
  corner: Curve
  content: Curve
  anchor: (side: number) => number
}
export type BackdropModel = {
  blur: (p: number) => number
  dim: (p: number) => number
  homeScale: (p: number) => number
  wallpaperScale: (p: number) => number
}
export type ReferenceFit = {
  launch: Spring
  close: Spring
  // Root-mean-square error of the spring against the measured width progress.
  launchError: number
  closeError: number
  // Start of the spring for each event, in ms relative to its first changed
  // frame. Negative when the motion began before the first decoded frame.
  shifts: Record<string, number>
  excluded: string[]
  // Icon corner radius as a fraction of the icon width, and the window corner
  // radius near full screen as a fraction of the screen width.
  iconRadius: number
  windowRadius: number
  geometry: (kind: Kind, dock: boolean) => GeometryModel
  backdrop: (kind: Kind, dock: boolean) => BackdropModel
  // Time spent fitting, in ms.
  cost: number
}

const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
const mean = (v: number[]) => (v.length ? sum(v) / v.length : NaN)
function median(v: number[]) {
  const s = [...v].sort((a, b) => a - b),
    n = s.length
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2
}

type Prepared = {
  event: ReferenceEvent
  samples: ReferenceSample[]
  dock: boolean
  side: number
  vertical: number
  frame: number
}

function prepare(event: ReferenceEvent): Prepared {
  const { icon, aspect } = event
  const samples = referenceSamples(event)
  // Rects in screen-width units so the Dock test sees a portrait screen.
  const dock = isDockSource(
    { x: icon.x, y: icon.y * aspect, width: icon.width, height: icon.height * aspect },
    { x: 0, y: 0, width: 1, height: aspect },
  )
  const steps = samples.slice(1).map((s, i) => s.t - samples[i].t)
  return {
    event,
    samples,
    dock,
    side: icon.x + icon.width / 2 - 0.5,
    vertical: icon.y + icon.height / 2 - 0.5,
    frame: median(steps),
  }
}

function curved({ event, samples }: Prepared) {
  if (event.kind !== 'close') return false
  const { icon } = event
  const ix = icon.x + icon.width / 2 - 0.5,
    iy = icon.y + icon.height / 2 - 0.5
  const far = Math.max(
    ...samples.map((s) => {
      const k = Math.abs(iy) > 1e-6 ? clamp(((s.top + s.bottom) / 2 - 0.5) / iy) : 1 - widthProgress(event,s)
      return Math.abs((s.left + s.right) / 2 - 0.5 - ix * k)
    }),
  )
  return far > curvedLimit
}

const widthProgress = (e: ReferenceEvent, s: ReferenceSample) =>
  (s.right - s.left - e.icon.width) / (1 - e.icon.width)

// Measured spring position: width progress, inverted for a close.
function series(e: Prepared, kind: Kind) {
  return e.samples.map((s) => {
    const w = widthProgress(e.event, s)
    return [s.t, kind === 'open' ? w : 1 - w]
  })
}

type Series = { rows: number[][]; lo: number; hi: number; step: number }

function seriesCost(spring: Spring, shift: number, rows: number[][]) {
  let total = 0
  for (const [t, m] of rows) {
    const d = (t < shift ? 0 : sampleSpring(t - shift, spring).position) - m
    total += d * d
  }
  return total
}

function bestShift(spring: Spring, s: Series) {
  let best = s.lo,
    lowest = Infinity
  for (let shift = s.lo; shift <= s.hi; shift += s.step) {
    const c = seriesCost(spring, shift, s.rows)
    if (c < lowest) [best, lowest] = [shift, c]
  }
  // Golden-section refinement inside the neighbouring grid cells.
  const g = (Math.sqrt(5) - 1) / 2
  let a = best - s.step,
    b = best + s.step
  for (let i = 0; i < 12; i++) {
    const c = b - g * (b - a),
      d = a + g * (b - a)
    if (seriesCost(spring, c, s.rows) < seriesCost(spring, d, s.rows)) b = d
    else a = c
  }
  return (a + b) / 2
}

// Two-parameter Nelder-Mead over log(response) and damping.
function simplex(f: (v: number[]) => number, start: number[], scale: number[]) {
  let pts = [start, [start[0] + scale[0], start[1]], [start[0], start[1] + scale[1]]].map((v) => ({
    v,
    c: f(v),
  }))
  for (let i = 0; i < simplexSteps; i++) {
    pts.sort((a, b) => a.c - b.c)
    const [best, mid, worst] = pts
    const centre = [(best.v[0] + mid.v[0]) / 2, (best.v[1] + mid.v[1]) / 2]
    const at = (k: number) => {
      const v = [centre[0] + k * (worst.v[0] - centre[0]), centre[1] + k * (worst.v[1] - centre[1])]
      return { v, c: f(v) }
    }
    const reflected = at(-1)
    if (reflected.c < best.c) {
      const expanded = at(-2)
      pts = [best, mid, expanded.c < reflected.c ? expanded : reflected]
    } else if (reflected.c < mid.c) pts = [best, mid, reflected]
    else {
      const contracted = at(0.5)
      if (contracted.c < worst.c) pts = [best, mid, contracted]
      else
        pts = pts.map((p, j) =>
          j === 0
            ? p
            : (() => {
                const v = [(p.v[0] + best.v[0]) / 2, (p.v[1] + best.v[1]) / 2]
                return { v, c: f(v) }
              })(),
        )
    }
  }
  pts.sort((a, b) => a.c - b.c)
  return pts[0].v
}

function fitSpring(events: Prepared[], kind: Kind, start?: Spring) {
  const all: Series[] = events.map((e) => {
    const rows = series(e, kind)
    const span = rows[rows.length - 1][0]
    // A close can start under the finger, so its spring may start late.
    return { rows, lo: -leadFrames * e.frame, hi: kind === 'close' ? span / 4 : 0, step: e.frame / 2 }
  })
  const toSpring = (v: number[]): Spring => ({ response: Math.exp(v[0]), damping: clamp(v[1], 0.05, 1) })
  let v: number[]
  if (start) v = [Math.log(start.response), start.damping]
  else {
    // Start from a critically damped spring that crosses half way at the
    // median measured half-way time.
    const halves = all.map(({ rows }) => {
      const i = rows.findIndex(([, m]) => m >= 0.5)
      if (i <= 0) return rows[Math.max(0, i)][0]
      const [t0, m0] = rows[i - 1],
        [t1, m1] = rows[i]
      return mix(t0, t1, (0.5 - m0) / (m1 - m0))
    })
    const half = Math.max(1, median(halves))
    let lo = 1,
      hi = 1e4
    for (let i = 0; i < 40; i++) {
      const r = Math.sqrt(lo * hi)
      if (sampleSpring(half, { response: r, damping: 1 }).position > 0.5) lo = r
      else hi = r
    }
    v = [Math.log(Math.sqrt(lo * hi)), 1]
  }
  let shifts = all.map(() => 0)
  // A refit starts close to the answer and needs one round.
  for (let round = 0; round < (start ? 1 : rounds); round++) {
    shifts = all.map((s) => bestShift(toSpring(v), s))
    v = simplex((x) => sum(all.map((s, i) => seriesCost(toSpring(x), shifts[i], s.rows))), v, [0.2, 0.1])
  }
  const fitted = toSpring(v)
  const spring = {
    response: Math.round(fitted.response * 10) / 10,
    damping: Math.round(fitted.damping * 1000) / 1000,
  }
  shifts = all.map((s) => bestShift(spring, s))
  const costs = all.map((s, i) => seriesCost(spring, shifts[i], s.rows))
  const n = sum(all.map((s) => s.rows.length))
  return {
    spring,
    shifts,
    error: Math.sqrt(sum(costs) / n),
    errors: costs.map((c, i) => Math.sqrt(c / all[i].rows.length)),
  }
}

// One row per decoded frame once the spring is running, in fit units.
type Row = {
  p: number
  width: number
  height: number
  dx: number
  dy: number
  lean: number | null
  anchor: [number, number] | null
  corner: number | null
  content: number | null
  blur: number | null
  dim: number | null
  homeScale: number | null
  wallpaperScale: number | null
}
type Measured = Prepared & { rows: Row[] }

// Remove measurement bias at rest, where the window must match the icon (p 0)
// or the screen (p 1) exactly: a cropped screen edge or a label under the icon
// otherwise leaves a constant offset that the curves would hold forever.
function unbias(rows: Row[], key: Key, at0: number, at1: number) {
  const values = (end: (p: number) => boolean, target: number) =>
    rows.filter((r) => end(r.p) && r[key] != null).map((r) => (r[key] as number) - target)
  const a = values((p) => p < rest, at0),
    b = values((p) => p > 1 - rest, at1)
  const off0 = a.length ? mean(a) : 0,
    off1 = b.length ? mean(b) : 0
  for (const r of rows) if (r[key] != null) r[key] = (r[key] as number) - mix(off0, off1, r.p)
}

function measure(e: Prepared, kind: Kind, spring: Spring, shift: number, iconRadius: number, windowRadius: number) {
  const { icon } = e.event
  const ix = icon.x + icon.width / 2,
    iy = icon.y + icon.height / 2
  const rows: Row[] = e.samples
    .filter((s) => s.t >= shift)
    .map((s) => {
      const q = sampleSpring(s.t - shift, spring).position
      const p = clamp(kind === 'open' ? q : 1 - q)
      let lean: number | null = null,
        anchor: [number, number] | null = null
      if (!s.clipped && s.topWidth > 0 && s.bottomWidth > 0) {
        const top = s.topWidth < s.bottomWidth
        const n = top ? 1 - s.topWidth / s.bottomWidth : 1 - s.bottomWidth / s.topWidth
        lean = top ? n : -n
        const wide = top ? s.bottomWidth : s.topWidth
        const offset = top ? s.topCenter - s.bottomCenter : s.bottomCenter - s.topCenter
        anchor = [wide * n * e.side, offset]
      }
      const radii = [s.radiusTop, s.radiusBottom].filter((r): r is number => r != null)
      const radius = s.clipped || !radii.length ? null : mean(radii)
      const r0 = iconRadius * icon.width
      return {
        p,
        width: widthProgress(e.event, s),
        height: (s.bottom - s.top - icon.height) / (1 - icon.height),
        dx: (s.left + s.right) / 2,
        dy: (s.top + s.bottom) / 2,
        lean,
        anchor,
        corner: radius == null ? null : (radius - r0) / (windowRadius - r0),
        content: s.icon == null ? null : 1 - s.icon,
        blur: s.blur,
        dim: s.dim,
        homeScale: s.homeScale,
        wallpaperScale: s.wallpaperScale,
      }
    })
  unbias(rows, 'width', 0, 1)
  unbias(rows, 'height', 0, 1)
  // Centre offsets from the straight icon-to-screen path.
  for (const r of rows) {
    r.dx -= mix(ix, 0.5, r.width)
    r.dy -= mix(iy, 0.5, r.height)
  }
  unbias(rows, 'dx', 0, 0)
  unbias(rows, 'dy', 0, 0)
  unbias(rows, 'lean', 0, 0)
  unbias(rows, 'corner', 0, 1)
  unbias(rows, 'content', 0, 1)
  for (const r of rows) {
    // Early in a launch the window is a rounded blob whose radius exceeds
    // the full-screen radius, so only the lower end is limited.
    if (r.corner != null) r.corner = Math.max(0, r.corner)
    if (r.content != null) r.content = clamp(r.content)
  }
  return rows
}

// Per-bin weighted least squares over the event positions, so the curves
// carry how the motion changes with the icon's place on the screen.
function solve(xs: number[][], ys: number[]) {
  const k = xs[0].length
  if (xs.length < k) return null
  const a = Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) => sum(xs.map((x) => x[i] * x[j]))),
  )
  const b = Array.from({ length: k }, (_, i) => sum(xs.map((x, n) => x[i] * ys[n])))
  if (k === 1) return a[0][0] > 1e-9 ? [b[0] / a[0][0]] : null
  const det = a[0][0] * a[1][1] - a[0][1] * a[1][0]
  // Reject bins whose events sit at (almost) one position.
  if (Math.abs(det) < 1e-6 * a[0][0] * a[1][1] + 1e-12) return null
  return [(b[0] * a[1][1] - b[1] * a[0][1]) / det, (b[1] * a[0][0] - b[0] * a[1][0]) / det]
}

function binOf(p: number) {
  return Math.min(bins - 1, Math.floor(p * bins))
}

type Key = 'width' | 'height' | 'dx' | 'dy' | 'lean' | 'corner' | 'content'

function curve(events: Measured[], key: Key, features: Features, at0: number[], at1: number[]): Curve {
  const points: number[][][] = at0.map(() => [])
  for (let bin = 0; bin < bins; bin++) {
    const xs: number[][] = [],
      ys: number[] = [],
      ps: number[] = []
    for (const e of events) {
      const rows = e.rows.filter((r) => binOf(r.p) === bin && r[key] != null)
      if (!rows.length) continue
      xs.push(features(e.side, e.vertical))
      ys.push(mean(rows.map((r) => r[key] as number)))
      ps.push(mean(rows.map((r) => r.p)))
    }
    const centre = mean(ps)
    if (!xs.length || !(centre > 0 && centre < 1)) continue
    const beta = solve(xs, ys)
    if (beta) beta.forEach((b, j) => points[j].push([centre, b]))
  }
  const tracks = points.map((list, j) => track([[0, at0[j]], ...list, [1, at1[j]]]))
  return (p, side, vertical) => {
    const x = features(side, vertical)
    return sum(tracks.map((f, j) => f(p) * x[j]))
  }
}

function backdropTrack(events: Measured[], key: 'blur' | 'dim' | 'homeScale' | 'wallpaperScale', at0: number) {
  const list: number[][] = []
  for (let bin = 0; bin < bins; bin++) {
    const values: number[] = [],
      ps: number[] = []
    for (const e of events) {
      const rows = e.rows.filter((r) => binOf(r.p) === bin && r[key] != null)
      if (!rows.length) continue
      values.push(mean(rows.map((r) => r[key] as number)))
      ps.push(mean(rows.map((r) => r.p)))
    }
    const centre = mean(ps)
    if (values.length && centre > 0) list.push([centre, mean(values)])
  }
  // At p 0 nothing has moved yet. Past the last bin the window hides the
  // backdrop and the fit stops, so track() holds the last measured value.
  return track([[0, at0], ...list])
}

// Feature sets. side and vertical are the icon centre minus the screen
// centre, in screen widths and heights. Even quantities depend on how far
// the icon is from the centre, odd ones flip sign with the side.
const even = (dock: boolean): Features =>
  dock ? (s) => [1, Math.abs(s)] : (s, v) => [1, Math.hypot(s, v)]
const alongX: Features = (s) => [s]
const alongY = (dock: boolean): Features => (dock ? (s) => [1, Math.abs(s)] : (_, v) => [v])

export function fitEvents(input: ReferenceEvent[]): ReferenceFit {
  const started = performance.now()
  const prepared = input.map(prepare)
  const excluded = prepared.filter(curved).map((e) => e.event.id)
  const shifts: Record<string, number> = {}
  const springs = {} as Record<Kind, { spring: Spring; error: number }>
  for (const kind of ['open', 'close'] as const) {
    let events = prepared.filter((e) => e.event.kind === kind && !excluded.includes(e.event.id))
    let fit = fitSpring(events, kind)
    // Events that no single spring can follow (an interrupted launch, a
    // flick that overshoots the icon) are outliers; refit without them.
    const typical = median(fit.errors)
    const outliers = events.filter((_, i) => fit.errors[i] > outlierRatio * typical)
    if (outliers.length) {
      excluded.push(...outliers.map((e) => e.event.id))
      events = events.filter((e) => !outliers.includes(e))
      fit = fitSpring(events, kind, fit.spring)
    }
    events.forEach((e, i) => (shifts[e.event.id] = fit.shifts[i]))
    springs[kind] = fit
  }
  const used = prepared.filter((e) => !excluded.includes(e.event.id))
  const iconRadius = median(
    used.map((e) => e.event.iconRadius).filter((r): r is number => r != null),
  )
  // Radius of the window once it has nearly covered the screen.
  const late: number[] = []
  for (const e of used) {
    const spring = springs[e.event.kind].spring
    for (const s of e.samples) {
      if (s.t < shifts[e.event.id] || s.clipped) continue
      const q = sampleSpring(s.t - shifts[e.event.id], spring).position
      const p = e.event.kind === 'open' ? q : 1 - q
      const radii = [s.radiusTop, s.radiusBottom].filter((r): r is number => r != null)
      if (p > 1 - 1 / bins && radii.length) late.push(mean(radii))
    }
  }
  const windowRadius = median(late)
  const measured: Measured[] = used.map((e) => ({
    ...e,
    rows: measure(
      e,
      e.event.kind,
      springs[e.event.kind].spring,
      shifts[e.event.id],
      iconRadius,
      windowRadius,
    ),
  }))
  const geometryCache = new Map<string, GeometryModel>()
  const backdropCache = new Map<string, BackdropModel>()
  const group = (kind: Kind, dock: boolean) =>
    measured.filter((e) => e.event.kind === kind && e.dock === dock)
  function geometry(kind: Kind, dock: boolean) {
    const id = kind + dock
    let model = geometryCache.get(id)
    if (model) return model
    const events = group(kind, dock)
    const f = even(dock),
      y = alongY(dock)
    const zero = (x: Features) => x(0, 0).map(() => 0)
    const unit = [1, 0]
    // The narrow row's centre offset gives the share of the inset that falls
    // on the left: anchor 0.5 + k * side, pooled over every unclipped row.
    const pairs = events.flatMap((e) => e.rows.flatMap((r) => (r.anchor ? [r.anchor] : [])))
    const k = sum(pairs.map(([x, o]) => x * o)) / Math.max(1e-9, sum(pairs.map(([x]) => x * x)))
    model = {
      width: curve(events, 'width', f, [0, 0], unit),
      height: curve(events, 'height', f, [0, 0], unit),
      dx: curve(events, 'dx', alongX, [0], [0]),
      dy: curve(events, 'dy', y, zero(y), zero(y)),
      lean: curve(events, 'lean', y, zero(y), zero(y)),
      corner: curve(events, 'corner', f, [0, 0], unit),
      content: curve(events, 'content', f, [0, 0], unit),
      anchor: (side) => 0.5 + k * side,
    }
    geometryCache.set(id, model)
    return model
  }
  function backdrop(kind: Kind, dock: boolean) {
    const id = kind + dock
    let model = backdropCache.get(id)
    if (model) return model
    const events = group(kind, dock)
    model = {
      blur: backdropTrack(events, 'blur', 0),
      dim: backdropTrack(events, 'dim', 0),
      homeScale: backdropTrack(events, 'homeScale', 1),
      wallpaperScale: backdropTrack(events, 'wallpaperScale', 1),
    }
    backdropCache.set(id, model)
    return model
  }
  return {
    launch: springs.open.spring,
    close: springs.close.spring,
    launchError: springs.open.error,
    closeError: springs.close.error,
    shifts,
    excluded,
    iconRadius,
    windowRadius,
    geometry,
    backdrop,
    cost: performance.now() - started,
  }
}

let cached: ReferenceFit | undefined
export function referenceFit() {
  return (cached ??= fitEvents(referenceEvents))
}
