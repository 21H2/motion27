import type { Rect } from './rect.js'

// Computed CSS is normally in px. A percentage uses the corresponding axis.
export function cornerRadius(css: string, w: number, h: number) {
  const [x, y = x] = css.trim().split(/\s+/)
  const value = (token: string, size: number) =>
    parseFloat(token) * (token.endsWith('%') ? size / 100 : 1)
  const r = Math.min(value(x, w), value(y, h), w / 2, h / 2)
  return Number.isFinite(r) && r > 0 ? r : undefined
}

// A box shutter's standard deviation is distance / sqrt(12). Measure the
// longer moving edge per axis, so off-centre expansion blurs unevenly even
// if the centre barely moves. Normalize exposure to a 60 Hz capture so
// high-refresh displays, scrubbing and slow playback follow the same path.
export function edgeBlur(current: Rect, adjacent: Rect, strength: number) {
  const delta = (a: number, b: number, w: number, h: number) =>
    Math.max(Math.abs(a - b), Math.abs(a + w - b - h))
  const exposure = strength / Math.sqrt(12)
  const limit = Math.min(current.width, current.height) / 90
  return {
    blurX: Math.min(limit, exposure * delta(current.x, adjacent.x, current.width, adjacent.width)),
    blurY: Math.min(limit, exposure * delta(current.y, adjacent.y, current.height, adjacent.height)),
  }
}
