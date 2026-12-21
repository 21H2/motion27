import { mix } from './oscillator.js'

// Shape-preserving cubic Hermite interpolation. Use progress rather than wall
// time so scrubbing, a held drag and a spring reversal visit the same outlines.
export function track(points: number[][]) {
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]))
  const tangent = points.map((_, i) => {
    const a = slopes[i - 1] ?? slopes[0],
      b = slopes[i] ?? slopes[i - 1]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return (x: number) => {
    if (x <= points[0][0]) return points[0][1]
    const i = points.findIndex(([t]) => x < t)
    if (i === -1) return points[points.length - 1][1]
    const [start, a] = points[i - 1],
      [end, b] = points[i]
    const dt = end - start,
      t = (x - start) / dt
    return (
      mix(a, b, t * t * (3 - 2 * t)) + dt * t * (1 - t) * ((1 - t) * tangent[i - 1] - t * tangent[i])
    )
  }
}
