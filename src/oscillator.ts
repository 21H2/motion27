// Math shared by the spring hooks and the reference fit. It has no imports so
// the fit can use it without importing spring.ts (which reads the fit).
export type Spring = { response: number; damping: number }
export type State = { position: number; velocity: number }
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
export const mix = (a: number, b: number, p: number) => a + (b - a) * p
export const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a))
// Exact solution of a unit-mass oscillator. Velocity is in progress units / second.
export function sampleSpring(
  ms: number,
  config: Spring,
  initial: State = { position: 0, velocity: 0 },
  target = 1,
): State {
  const w = (2000 * Math.PI) / Math.max(1, config.response),
    z = clamp(config.damping, 0.01, 1),
    t = Math.max(0, ms) / 1000
  const x = initial.position - target,
    v = initial.velocity,
    d = z * w,
    wd = w * Math.sqrt(1 - z * z),
    decay = Math.exp(-d * t)
  const c = Math.cos(wd * t),
    s = wd < 1e-7 ? t : Math.sin(wd * t) / wd
  return {
    position: target + decay * (x * c + (v + d * x) * s),
    velocity: decay * (v * c - (d * v + w * w * x) * s),
  }
}
