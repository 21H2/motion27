import { calibration } from './calibration.js'
import { clamp, range } from './spring.js'
import type { Rect } from './geometry.js'
import type { AppGesture } from './swipe.js'

// Both ends of each scanline share one height. The edge opposite the
// icon travels first, while the near edge lingers and stays narrower.
export function cornerFlight(
  source: Rect,
  dest: Rect,
  rect: Rect & { lean: number; anchor: number },
  opening: boolean,
  lag = 1,
  gesture?: AppGesture,
) {
  const { x, width } = rect
  const ox = (source.x + source.width / 2 - dest.x) / dest.width
  const oy = (source.y + source.height / 2 - dest.y) / dest.height
  const side = range(Math.abs(ox - 0.5), 0.13, 0.33) * range(Math.abs(oy - 0.5), 0.08, 0.31)
  // The two edges travel at different rates. The narrow end stays
  // inside the icon's center line, even on a hard reversal. Keep the
  // pivot constant through a grab to reuse the displacement texture.
  const anchor = 0.5 + (rect.anchor - 0.5) * (1 - 0.22 * side)
  const travel = clamp((width - source.width) / Math.max(1, dest.width - source.width))
  const gain = clamp(lag, 0, 1.6)
  const top = oy < 0.5
  // Live swipes already integrate the two widths independently. Never
  // apply a second delay on release or when reversing a flight.
  const extra =
    gesture || opening
      ? 0
      : oy > 0.8
        ? 0.23 * Math.abs(rect.lean) * side
        : 0.15 * side * Math.sin(Math.PI * range(1 - travel, 0, 0.78))
  const limit = opening && !gesture ? Math.max(0, 1 - source.width / width) : 1
  const bend = Math.min(limit, 0.37, gain * (Math.abs(rect.lean) + extra))
  const lean = (rect.lean ? Math.sign(rect.lean) : top ? 1 : -1) * bend
  const y = rect.y
  const height = rect.height
  const row = (v: number, inset: number) => ({
    x: x + width * anchor * inset,
    right: x + width * (1 - (1 - anchor) * inset),
    y: y + v * height,
  })
  const a = row(0, Math.max(0, lean)),
    b = row(1, Math.max(0, -lean))
  const positions = [
    { x: a.x, y: a.y },
    { x: a.right, y: a.y },
    { x: b.right, y: b.y },
    { x: b.x, y: b.y },
  ]
  return {
    x,
    y,
    width,
    height,
    lean,
    anchor,
    positions,
    roundness:
      1 +
      side *
        (oy > 0.85 ? calibration.dock.round : calibration.grid.round) *
        1.55 *
        Math.min(1, bend * 7) *
        range(width / source.width, 1, 2.6),
  }
}
