import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { calibration } from './calibration.js'
import { sampleSpring, type Spring, type State } from './oscillator.js'

export { clamp, mix, range, sampleSpring } from './oscillator.js'
export type { Spring, State } from './oscillator.js'
export type Device = 'iphone' | 'ipad'
export type MotionOptions = Partial<Spring> & { speed?: number; reducedMotion?: boolean }
export type MotionProps = MotionOptions & { open: boolean; progress?: number; device?: Device }
export const presets = {
  launch: calibration.launch,
  expand: calibration.launch,
  // A tap from a fully open app includes the initial lift. The measured
  // close spring only describes the contraction after the lift.
  close: {
    response: calibration.close.response + calibration.launch.response / 2,
    damping: calibration.close.damping,
  },
  switcher: { response: 490, damping: 0.83 },
  folder: { response: 390, damping: 0.8 },
  search: { response: 330, damping: 0.91 },
  siri: { response: 355, damping: 0.82 },
  island: { response: 370, damping: 0.78 },
  control: { response: 390, damping: 0.87 },
  notification: { response: 420, damping: 0.79 },
  sheet: { response: 450, damping: 0.9 },
  popover: { response: 320, damping: 0.81 },
  push: { response: 430, damping: 0.97 },
  menu: { response: 345, damping: 0.79 },
  alert: { response: 310, damping: 0.84 },
  keyboard: { response: 360, damping: 0.93 },
  switch: { response: 285, damping: 0.76 },
  dock: { response: 350, damping: 0.83 },
  window: { response: 480, damping: 0.9 },
  menuBar: { response: 310, damping: 0.92 },
  unlock: { response: 520, damping: 0.88 },
  press: { response: 230, damping: 0.77 },
  drawer: { response: 430, damping: 0.91 },
  tab: { response: 320, damping: 0.83 },
  toast: { response: 360, damping: 0.81 },
  disclosure: { response: 360, damping: 0.96 },
  swipeAction: { response: 330, damping: 0.85 },
} as const satisfies Record<string, Spring>
export type Preset = keyof typeof presets
export function springFor(preset: Preset, device: Device = 'iphone', opening = true): Spring {
  if (preset === 'expand' && !opening) return calibration.close
  if (device === 'ipad' && preset === 'siri' && !opening) return { response: 168, damping: 1 }
  if (device === 'ipad' && preset === 'search') return { response: 520, damping: 0.84 }
  return presets[preset]
}
export function settleTime(config: Spring) {
  const limit = Math.max(2000, config.response * 15)
  let last = 0
  for (let t = 0; t < limit; t += 4) {
    const { position, velocity } = sampleSpring(t, config)
    if (Math.abs(1 - position) > 0.001 || Math.abs(velocity) > 0.025) last = t
  }
  return last + 4
}
const query = '(prefers-reduced-motion: reduce)'
function listen(fn: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const media = window.matchMedia(query)
  media.addEventListener('change', fn)
  return () => media.removeEventListener('change', fn)
}
export function useReducedMotion() {
  return useSyncExternalStore(
    listen,
    () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches,
    () => false,
  )
}
export function useMotionState(
  target: number,
  options: MotionOptions = {},
  controlled?: number,
  releaseVelocity = 0,
) {
  const { response = 440, damping = 0.86, speed = 1 } = options
  const safeResponse = Number.isFinite(response) ? Math.max(1, response) : 440
  const safeDamping = Number.isFinite(damping) ? damping : 0.86
  const safeSpeed = Number.isFinite(speed) ? Math.max(0, speed) : 1
  const preference = useReducedMotion(),
    reduce = options.reducedMotion ?? preference
  const state = useRef<State>({ position: controlled ?? target, velocity: 0 })
  const held = useRef(false)
  const [, set] = useState(state.current)
  const publish = useCallback((s: State) => {
    state.current = s
    set(s)
  }, [])
  useEffect(() => {
    if (controlled != null || reduce) {
      held.current = controlled != null && !reduce
      state.current = { position: controlled ?? target, velocity: 0 }
      return
    }
    if (safeSpeed <= 0 || (state.current.position === target && state.current.velocity === 0)) return
    let handle = 0
    const start = performance.now(),
      initial = held.current
        ? { position: state.current.position, velocity: releaseVelocity }
        : state.current
    held.current = false
    function step(now: number) {
      const next = sampleSpring(
        (now - start) * safeSpeed,
        { response: safeResponse, damping: safeDamping },
        initial,
        target,
      )
      if (Math.abs(next.position - target) < 0.001 && Math.abs(next.velocity) < 0.025) {
        publish({ position: target, velocity: 0 })
        return
      }
      publish(next)
      handle = requestAnimationFrame(step)
    }
    handle = requestAnimationFrame(step)
    return () => cancelAnimationFrame(handle)
  }, [target, controlled, reduce, safeResponse, safeDamping, safeSpeed, publish, releaseVelocity])
  return controlled != null || reduce ? { position: controlled ?? target, velocity: 0 } : state.current
}
export function useMotion(target: number, options: MotionOptions = {}, controlled?: number) {
  return useMotionState(target, options, controlled).position
}
export function useTransitionProgress(preset: Preset, props: MotionProps) {
  const base = springFor(preset, props.device, props.open)
  return useMotion(
    Number(props.open),
    { ...props, response: props.response ?? base.response, damping: props.damping ?? base.damping },
    props.progress,
  )
}
