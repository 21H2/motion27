import { track } from './track.js'
import { clamp, mix, range } from './oscillator.js'
import { calibration } from './calibration.js'
import { isDockSource, type Rect } from './rect.js'

export { isDockSource, type Rect }

function ease(x: number) {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}

// Median trajectories for the outside icons. Each axis, the two spans
// and the content hand-off have their own relationship to spring travel.
const [outerWidth, outerHeight, outerRise, outerMargin, outerPinch, outerContent] = Array.from(
  { length: 6 },
  (_, i) => track(calibration.edgeReturn.map((row) => [row[0], row[i + 1]])),
)

// The clock is normalized spring displacement. Derive the bounds from
// distances to the viewport, without a device-specific coordinate system.
function expansion(p: number, opening: boolean, dock: boolean) {
  if (!dock) return p
  if (opening) return p + p * (1 - p) * (0.02 + 0.379 * p)
  return p * (0.802 + 0.198 * p ** 4) * ease((p - 0.028) / 0.324)
}
export function appGeometry(
  source: Rect,
  destination: Rect,
  progress: number,
  opening = true,
  dock = isDockSource(source, destination),
) {
  const p = clamp(progress)
  const ax = source.x + source.width / 2,
    ay = source.y + source.height / 2
  const bx = destination.x + destination.width / 2,
    by = destination.y + destination.height / 2
  const side = clamp((ax - bx) / destination.width, -0.5, 0.5)
  const vertical = clamp((ay - by) / destination.height, -0.5, 0.5)
  const edge = ease(range(Math.abs(side), 0.12, 0.335))
  const blend = dock && !opening ? edge : 0
  const widthProgress = mix(expansion(p, opening, dock), outerWidth(p), blend)
  const aspectChange = clamp(
    1 - (source.height * destination.width) / (source.width * destination.height),
  )
  const profile = dock ? calibration.dock : calibration.grid
  const lag = profile.lag * 2 * aspectChange
  const heightProgress = mix(
    dock
      ? opening
        ? widthProgress / (1 + lag * (1.08 - 0.035 * widthProgress) * (1 - widthProgress))
        : widthProgress * (0.77 + 0.32 * ease(range(p, 0.28, 0.61)) - 0.09 * p ** 4)
      : widthProgress / (1 + lag * (1 - widthProgress)),
    outerHeight(p),
    blend,
  )
  const w = mix(source.width, destination.width, widthProgress)
  const h = mix(source.height, destination.height, heightProgress)
  // The finger lifts the card before the trailing edge starts to dock.
  const lift = 1 - Math.exp(-13.5 * p * p)
  const rise = mix(
    opening
      ? widthProgress * (1 - (0.094 + 0.145 * widthProgress) * lag * (1 - widthProgress) ** 1.5)
      : (0.85 * lift) / (1 - Math.exp(-13.5)) + 0.15 * p ** 3,
    outerRise(p),
    blend,
  )
  const y = dock
    ? mix(source.y, destination.y, rise)
    : mix(ay, by, 1 - (1 - heightProgress) ** (1 + Math.abs(vertical) * 0.68)) - h / 2
  const fx = dock
    ? opening
      ? widthProgress - 0.15 * widthProgress * (1 - widthProgress)
      : rise
    : widthProgress
  // The leading edge covers the larger distance on an off-center launch.
  const gap =
    side > 0 ? destination.x + destination.width - source.x - source.width : source.x - destination.x
  const margin = gap * mix((1 - widthProgress) ** (1 + Math.abs(side) * 0.32), 1 - outerMargin(p), blend)
  const outer = side > 0 ? destination.x + destination.width - margin - w : destination.x + margin
  const drift = dock && !opening ? (bx - ax) * 2.55 * p * (1 - p) * (1 - edge) : 0
  const x = mix(mix(ax, bx, fx) + drift - w / 2, outer, edge * (dock ? 1 : 0.82))
  const anchor = clamp(0.5 + (side * profile.anchor) / (1 + Math.abs(side) * 0.58))
  const direction = dock ? -1 : -Math.sign(vertical) * ease(range(Math.abs(vertical), 0.045, 0.26))
  const pinch = mix(
    opening
      ? profile.pull *
          Math.sqrt(widthProgress) *
          (1 - widthProgress) *
          (0.93 + 0.7 * widthProgress + 0.35 * widthProgress ** 3)
      : 0.226 * Math.sin(Math.PI * clamp((p - 0.025) / 0.57)) ** 1.35,
    outerPinch(p),
    blend,
  )
  const lean =
    p === 0 || p === 1
      ? 0
      : direction *
        (dock ? pinch : profile.pull * (2 + edge * 0.6) * widthProgress * (1 - widthProgress))
  const corner = 1 - (1 - clamp(widthProgress * 2.04)) ** 1.74
  const radius = mix(
    calibration.iconRadius * source.width,
    calibration.windowRadius * destination.width,
    corner,
  )
  const content = mix(
    dock
      ? opening
        ? ease(range(widthProgress, 0.137, 0.412))
        : ease(range(widthProgress, 0.067, 0.209))
      : ease(range(widthProgress, 0.134, 0.344)),
    outerContent(p),
    blend,
  )
  // Retain the v0.2 transform field for consumers using a planar fallback.
  // Horizontal lines are level. The actual renderer uses the curved field.
  const near = Math.max(0, lean),
    far = Math.max(0, -lean)
  const ratio = (1 - near) / (1 - far)
  const skew = (w * anchor * (far * ratio - near)) / Math.max(1, h)
  const transform =
    lean === 0
      ? 'none'
      : 'matrix3d(' +
        [
          1 - near,
          0,
          0,
          0,
          skew,
          ratio,
          0,
          (ratio - 1) / h,
          0,
          0,
          1,
          0,
          w * anchor * near,
          0,
          0,
          1,
        ].join(',') +
        ')'
  return {
    x,
    y,
    width: w,
    height: h,
    transform,
    widthProgress,
    drift,
    anchor,
    corner,
    radius,
    content,
    lean,
  }
}

export function appBackdrop(progress: number, opening: boolean, dock = false, width = 390) {
  const p = clamp(progress)
  const profile = dock ? calibration.dock : calibration.grid
  const q = expansion(p, opening, dock)
  const strength = opening ? q ** 1.6 : ease(range(p ** 0.61, 0.11, 0.72))
  return {
    homeScale: 1 - 0.11 * (opening ? p ** 4 : 1 - (1 - p) ** 5),
    wallpaperScale: 1 + 0.155 * (opening ? ease(range(p, 0.62, 1)) : 1 - (1 - p) ** 9),
    blur: width * profile.blur * strength * (opening ? 1 : 2),
    dim: clamp(profile.dim * (opening ? q : strength)),
  }
}

// iPad film coordinates converted from a 2748px active screen to 1194 CSS px.
const bottomTrack = track([
  [0, 0],
  [0.044, 22],
  [0.148, 45.6],
  [0.278, 65.6],
  [0.413, 76.8],
  [0.54, 81.6],
  [0.651, 90.2],
  [0.745, 99.5],
  [0.821, 104],
  [0.88, 107.4],
  [0.924, 110.2],
  [0.957, 112],
  [0.979, 114],
  [1, 118],
])
const diameterTrack = track([
  [0, 0],
  [0.044, 44],
  [0.148, 64],
  [0.278, 71],
  [0.413, 76],
  [0.65, 81],
  [0.745, 85],
  [0.88, 87],
  [1, 90.5],
])
const shoulderTrack = track([
  [0, 0],
  [0.044, 37],
  [0.148, 44],
  [0.278, 48],
  [0.413, 49],
  [0.65, 42],
  [0.745, 31],
  [0.821, 19],
  [0.852, 0],
])
const gapTrack = track([
  [0, 0],
  [0.852, 0],
  [0.88, 6],
  [0.924, 14],
  [0.957, 18.3],
  [0.979, 21],
  [1, 27.5],
])

export function dropGeometry(progress: number) {
  const p = clamp(progress),
    bottom = bottomTrack(p),
    diameter = diameterTrack(p),
    r = diameter / 2
  const top = gapTrack(p),
    neck = shoulderTrack(p)
  const belly = Math.max(top, bottom - r)
  const mid = 80
  const neckY = Math.max(0, belly * 0.34)
  const narrow = mix(r * 0.97, neck, 0.83 * range(p, 0.62, 0.852))
  const seam = range(p, 0.852, 1)
  // Rounded shoulders flatten into the bezel. After release the tiny apex
  // rounds out while the lower arc keeps descending.
  const shoulder = neck + Math.min(9, neck * 0.36)
  const path =
    p < 0.852
      ? `M${mid - shoulder} 0 H${mid + shoulder}
 C${mid + neck} 0 ${mid + narrow} ${neckY * 0.4} ${mid + narrow} ${neckY}
 C${mid + narrow} ${neckY * 1.25} ${mid + r} ${belly * 0.57} ${mid + r} ${belly}`
      : `M${mid} ${top} C${mid + r * mix(0.31, 0.5523, seam)} ${top} ${mid + r} ${mix(top, belly, 0.448)} ${mid + r} ${belly}`
  const d =
    path +
    ` C${mid + r} ${belly + r * 0.5523} ${mid + r * 0.5523} ${bottom} ${mid} ${bottom}
 C${mid - r * 0.5523} ${bottom} ${mid - r} ${belly + r * 0.5523} ${mid - r} ${belly} ` +
    (p < 0.852
      ? `C${mid - r} ${belly * 0.57} ${mid - narrow} ${neckY * 1.25} ${mid - narrow} ${neckY}
 C${mid - narrow} ${neckY * 0.4} ${mid - neck} 0 ${mid - shoulder} 0Z`
      : `C${mid - r} ${mix(top, belly, 0.448)} ${mid - r * mix(0.31, 0.5523, seam)} ${top} ${mid} ${top}Z`)
  return { bottom, diameter, top, belly, neck, d: d.replace(/\s+/g, ' ') }
}
