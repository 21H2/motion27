import { flushSync } from 'react-dom'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  clamp,
  mix,
  range,
  sampleSpring,
  presets,
  useMotionState,
  type MotionOptions,
  type Spring,
} from './spring.js'
import { calibration } from './calibration.js'
import { appGeometry, type Rect } from './geometry.js'

/** Distances in viewport fractions. Speeds are fractions per second. */
export type AppGesture = {
  /** Displayed height in CSS pixels, including any host scaling. */
  viewportHeight?: number
  reopen?: number
  releaseSpring?: Spring
  /** The pose being caught if a cancellation or reopening is still in flight. */
  previous?: AppGesture
  origin: number
  pull: number
  lateral: number
  vx: number
  vy: number
  progress: number
  phase: 'held' | 'closing' | 'cancelled'
}

export function swipeSample(
  pull: number,
  lateral: number,
  vx: number,
  vy: number,
  origin = 1,
): AppGesture {
  const d = clamp(pull, 0, 1.25)
  return {
    origin,
    pull: d,
    lateral: clamp(lateral, -1, 1),
    vx: clamp(vx, -5, 5),
    vy: clamp(vy, -5, 5),
    progress: origin * (1 - 0.465 * (1 - Math.exp(-3.6 * d))),
    phase: 'held',
  }
}

export function releaseSwipe(s: AppGesture, cancel = false) {
  // The motion model works in screen fractions, but the user's finger
  // moves in CSS pixels. Keep the commit distance small even on a tablet.
  const height = s.viewportHeight ?? 850
  const interrupted = 1 - range(s.origin, 0.76, 0.99)
  const threshold = clamp(height * 0.011, 4, 6) - interrupted
  const lift = s.pull * height
  // A flick can cover the last few pixels. A downward reversal can still
  // cancel, and tiny pointer jitter never commits regardless of velocity.
  const projected = lift + clamp(s.vy * 0.125, -0.36, 0.25) * height
  const close = !cancel && lift >= 3 && projected >= threshold
  const phase = close ? 'closing' : 'cancelled'
  const velocity = close
    ? -clamp(1.8 + s.vy * 1.18 + s.pull * 2.1, 0, Math.min(6.2, s.progress * 11.4))
    : clamp(-s.vy * 0.7, -2 * (1 - s.progress), 3.5)
  return { open: !close, velocity, gesture: { ...s, phase } as AppGesture }
}

type SwipeOptions = {
  /** Fraction of the viewport, measured upward from the bottom, that can start a swipe. */
  startRegion?: number
  enabled: boolean
  progress: number
  onProgress: (p: number) => void
  onRelease: (open: boolean, velocity: number) => void
  releaseSpring?: Spring
}
type Touch = {
  origin: number
  id: number
  x: number
  y: number
  lastX: number
  lastY: number
  w: number
  h: number
  time: number
  sample: AppGesture
}

export function useAppSwipe<T extends HTMLElement = HTMLDivElement>({
  enabled,
  startRegion = 1 / 3,
  progress,
  onProgress,
  onRelease,
  releaseSpring,
}: SwipeOptions) {
  const [gesture, update] = useState<AppGesture>()
  const pointer = useRef<Touch | null>(null),
    dragged = useRef(false)
  const decay = useRef(0)
  useEffect(() => () => cancelAnimationFrame(decay.current), [])
  useEffect(() => {
    if (!pointer.current && (progress <= 0 || progress >= 1)) update(undefined)
  }, [progress])
  function onPointerDown(e: PointerEvent<T>) {
    if (e.button !== 0 || !e.isPrimary || pointer.current) return
    dragged.current = false
    if (!enabled) return
    const { top, width: w, height: h } = e.currentTarget.getBoundingClientRect()
    if (!h || !w || (e.clientY - top) / h < 1 - clamp(startRegion)) return
    pointer.current = {
      origin: clamp(progress),
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      w,
      h,
      time: e.timeStamp,
      sample: swipeSample(0, 0, 0, 0),
    }
  }
  function onPointerMove(e: PointerEvent<T>, ending = false) {
    const d = pointer.current
    if (!d || e.pointerId !== d.id) return
    const first = !dragged.current
    if (first) {
      const lift = d.y - e.clientY
      if (lift < 1.5 || lift < Math.abs(d.x - e.clientX) * 0.45) return
      // A dock press and flick can finish before the first launch frame.
      if (progress <= 0 && !ending) return
      d.origin = clamp(progress)
      if (!ending) e.currentTarget.setPointerCapture(e.pointerId)
      dragged.current = true
    }
    const dt = Math.max(8, e.timeStamp - d.time) / 1000
    // Blending the first movement with a fictitious zero velocity
    // swallowed the short, fast swipe that interrupts a launch.
    const weight = first ? 1 : 1 - Math.exp(-dt / 0.022)
    const previous = first ? (d.origin < 1 ? gesture : undefined) : d.sample.previous
    d.sample = swipeSample(
      (d.y - e.clientY) / d.h,
      (e.clientX - d.x) / d.w,
      mix(d.sample.vx, (e.clientX - d.lastX) / d.w / dt, weight),
      mix(d.sample.vy, (d.lastY - e.clientY) / d.h / dt, weight),
      d.origin,
    )
    d.sample.viewportHeight = d.h
    if (previous) d.sample.previous = previous
    d.lastX = e.clientX
    d.lastY = e.clientY
    d.time = e.timeStamp
    // The first move takes ownership from the running spring. Commit the
    // caught pose in this frame before the old clock is cancelled. Later
    // moves can be batched at the browser's normal input cadence.
    const publish = () => {
      update(d.sample)
      onProgress(d.sample.progress)
    }
    if (first) flushSync(publish)
    else publish()
    cancelAnimationFrame(decay.current)
    let last = performance.now() + 16
    const settle = (now: number) => {
      if (pointer.current !== d) return
      const f = Math.exp(-Math.max(0, now - last) / 49)
      if (f === 1) {
        decay.current = requestAnimationFrame(settle)
        return
      }
      last = now
      d.sample = { ...d.sample, vx: d.sample.vx * f, vy: d.sample.vy * f }
      update(d.sample)
      if (Math.hypot(d.sample.vx, d.sample.vy) > 0.01) decay.current = requestAnimationFrame(settle)
    }
    decay.current = requestAnimationFrame(settle)
  }
  function finish(e: PointerEvent<T>, cancel = false) {
    const d = pointer.current
    if (!d || e.pointerId !== d.id) return
    // Some touch devices report a short swipe as just down and up.
    if (!cancel && !dragged.current) onPointerMove(e, true)
    pointer.current = null
    cancelAnimationFrame(decay.current)
    if (!dragged.current) return
    // The release event can carry the last few pixels of a short flick,
    // particularly when touch events have been coalesced by the browser.
    const elapsed = Math.max(0, e.timeStamp - d.time)
    const dy = (d.lastY - e.clientY) / d.h
    const dx = (e.clientX - d.lastX) / d.w
    if (!cancel && (dy || dx)) {
      const dt = Math.max(8, elapsed) / 1000
      const weight = 1 - Math.exp(-dt / 0.022)
      const final = swipeSample(
        (d.y - e.clientY) / d.h,
        (e.clientX - d.x) / d.w,
        mix(d.sample.vx, dx / dt, weight),
        mix(d.sample.vy, dy / dt, weight),
        d.origin,
      )
      d.sample = { ...final, viewportHeight: d.h, previous: d.sample.previous }
      flushSync(() => {
        update(d.sample)
        onProgress(final.progress)
      })
    } else if (elapsed > 140) {
      d.sample = { ...d.sample, vx: 0, vy: 0 }
    }
    if (!d.origin) {
      update(undefined)
      onRelease(cancel || d.sample.pull * d.h < 3, 0)
      return
    }
    const result = releaseSwipe(d.sample, cancel)
    update({ ...result.gesture, releaseSpring })
    onRelease(result.open, result.velocity)
  }
  function cancel(e: PointerEvent<T>) {
    finish(e, true)
  }
  function restart(from = 0, prior = gesture) {
    pointer.current = null
    cancelAnimationFrame(decay.current)
    update(prior && from > 0.001 && from < 1 ? { ...prior, reopen: from } : undefined)
  }
  return {
    gesture,
    dragged,
    restart,
    bind: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (e: PointerEvent<T>) => finish(e),
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
    },
  }
}

// The player owns the clock. Recover a continuous release time from its
// spring position, including during slow playback and after a pause.
export function flightTime(p: number, s: AppGesture) {
  if (p >= s.progress) return 0
  const initial = { position: s.progress, velocity: releaseSwipe(s).velocity }
  const spring = s.releaseSpring ?? presets.close
  const damping = clamp(spring.damping, 0.01, 1)
  const firstCrossing = damping < 1 ? spring.response / (2 * Math.sqrt(1 - damping * damping)) : Infinity
  let lo = 0,
    hi = Math.min(firstCrossing, Math.max(760, spring.response * 3))
  for (let i = 0; i < 15; i++) {
    const ms = (lo + hi) / 2
    if (sampleSpring(ms, spring, initial, 0).position > p) lo = ms
    else hi = ms
  }
  return (hi + lo) / 2
}
export function swipeOrigin(
  source: Rect,
  dest: Rect,
  dock: boolean,
  s: AppGesture,
): ReturnType<typeof appGeometry> {
  return s.previous
    ? swipeGeometry(source, dest, s.origin, dock, s.previous)
    : appGeometry(source, dest, s.origin, true, dock)
}

export function swipeGeometry(
  source: Rect,
  dest: Rect,
  p: number,
  dock: boolean,
  s: AppGesture,
): ReturnType<typeof appGeometry> {
  const rect = solveGesture(source, dest, p, dock, s)
  rect.widthProgress = (rect.width - source.width) / Math.max(1, dest.width - source.width)
  rect.radius = mix(
    calibration.iconRadius * source.width,
    calibration.windowRadius * dest.width,
    rect.corner,
  )
  return rect
}

function solveGesture(
  source: Rect,
  dest: Rect,
  p: number,
  dock: boolean,
  s: AppGesture,
): ReturnType<typeof appGeometry> {
  if (s.reopen != null) {
    const prior = swipeGeometry(source, dest, s.reopen, dock, { ...s, reopen: undefined })
    const q = clamp((p - s.reopen) / (1 - s.reopen || 1))
    const base = appGeometry(source, dest, q, true, dock)
    const remain = 1 - base.widthProgress
    const vertical = 1 - clamp((base.height - source.height) / Math.max(1, dest.height - source.height))
    const width = base.width + (prior.width - source.width) * remain
    const height = base.height + (prior.height - source.height) * vertical
    return {
      ...base,
      width,
      height,
      x: mix(prior.x, dest.x, 1 - remain),
      y: mix(prior.y, dest.y, 1 - vertical),
      corner: mix(base.corner, prior.corner, remain),
      content: Math.max(base.content, prior.content),
      lean: clamp(base.lean + prior.lean * remain ** 3, -0.36, 0.36),
    }
  }
  const origin = swipeOrigin(source, dest, dock, s)
  const originHeight = origin.height
  const tension = 1 - Math.exp(-s.pull * 3.6)
  const speed = clamp(Math.hypot(s.vx, s.vy) / 4)
  const scale = 1 - tension * (0.55 + 0.125 * speed)
  const cx = origin.x + origin.width / 2 + dest.width * 0.4 * Math.tanh(s.lateral * 1.65)
  const cy = origin.y + originHeight / 2 - dest.height * tension * (0.119 + 0.018 * speed)
  // Arresting the upward stretch compresses the short edge before
  // translation starts. A still finger releases that extra compression.
  const catchWeight = (1 - range(s.origin, 0.78, 0.985)) * range(s.pull, 0, 0.04) * speed
  const w = origin.width * scale * (1 + 0.055 * catchWeight),
    h = originHeight * scale * (1 - 0.088 * speed * tension - 0.07 * catchWeight)
  const vertical = clamp((0.5 - (source.y + source.height / 2 - dest.y) / dest.height) * 3, -1, 1)
  const sign = dock ? -1 : vertical
  // Even a brief lift pulls the lower corners in. The extra tension
  // fades as the hand takes over or an opening is caught in flight.
  const lipPull = range(s.origin, 0.8, 1) * tension * (1 - tension) ** 3
  const handLean = clamp(
    origin.lean * (1 - tension) +
      sign * (lipPull * 0.36 + tension * (0.028 + 0.135 * speed + 0.38 * catchWeight)),
    -0.36,
    0.36,
  )
  const heldY = cy - originHeight * 0.035 * catchWeight
  const held = { ...origin, x: cx - w / 2, y: heldY - h / 2, width: w, height: h, lean: handLean }
  if (s.phase === 'held' || p === s.progress) return held
  if (s.phase === 'cancelled') {
    const q = clamp((p - s.progress) / (1 - s.progress || 1), -0.12, 1)
    const full = appGeometry(source, dest, 1, true, dock)
    return {
      ...held,
      x: mix(held.x, full.x, q),
      y: mix(held.y, full.y, q),
      width: mix(w, full.width, q),
      height: mix(h, full.height, q),
      lean: handLean * (1 - q),
      corner: mix(held.corner, 1, q),
      content: mix(held.content, 1, q),
    }
  }
  if (p <= 0) return appGeometry(source, dest, 0, false, dock)
  const ms = flightTime(p, s)
  const toX = source.x + source.width / 2,
    toY = source.y + source.height / 2
  const dx = toX - cx,
    dy = toY - heldY
  const vx = s.vx * dest.width,
    vy = -s.vy * dest.height
  const distance = Math.hypot(dx / dest.width, dy / dest.height)
  const reach = clamp(distance * 1.95)
  const speedY = clamp(s.vy / 4.5)
  const energy = clamp(0.78 * speedY + 0.22 * tension)
  // While the launch is incomplete the leading edge is still stretching.
  // A longer pull dissipates that stretch and follows the finger instead.
  const caught = (1 - range(s.origin, 0.79, 1)) * Math.exp(-4 * tension * tension)
  const side = clamp(Math.abs(toX - dest.x - dest.width / 2) / (0.33 * dest.width))
  const omega = (2 * Math.PI * 1000) / (s.releaseSpring?.response ?? presets.close.response)
  const rate = omega * (1.2 + energy * 0.48 - reach * 0.12)
  const closing = rate * (0.78 + energy * 0.26)
  const stiffness = mix(rate * (1 + energy ** 2 * 0.75), closing, caught)
  const solve = (from: number, to: number, frequency: number, damping: number, v: number) =>
    sampleSpring(
      ms,
      { response: (2000 * Math.PI) / frequency, damping },
      { position: from, velocity: v },
      to,
    ).position

  // Independent inertial springs for translation, span and the near lip.
  // Velocities are CSS pixels per second, relative to the caught rectangle.
  const rateX = mix(omega * (1.42 - 0.18 * side - 0.36 * energy), closing, caught)
  const rateY = mix(omega * (1.19 - 0.17 * energy), closing * 1.068, caught)
  const px = solve(
    cx,
    toX,
    rateX,
    0.96 - 0.11 * caught,
    vx * 0.54 + dx * rateX * speedY * 0.855 * caught,
  )
  const py = solve(
    heldY,
    toY,
    rateY,
    0.95 - 0.09 * caught,
    vy * (0.22 - 0.17 * caught) + dy * rateY * speedY * 0.38 * caught,
  )
  const spanVelocity = (source.width - w) * stiffness * speedY * (0.26 + 0.69 * caught)
  const far = solve(w, source.width, stiffness, 0.92 - 0.11 * energy - 0.023 * caught, spanVelocity)
  const lip = w * (1 - Math.abs(handLean))
  // Couple the lip's frequency to its normalized release velocity. A short
  // fast throw otherwise drives the lip past zero and leaves a pinched icon.
  const lipSpeed = 0.14 + speedY * (0.36 + 1.42 * caught) + 0.022 * side
  const edgeRate = stiffness * Math.max(mix(1.23 + 0.09 * side, 0.54, caught), lipSpeed / 1.46)
  const near = solve(
    lip,
    source.width,
    edgeRate,
    0.97 + 0.03 * caught,
    (source.width - lip) * stiffness * lipSpeed,
  )
  const heightRate = stiffness * (1 + 0.295 * caught - 0.077 * energy * (1 - caught))
  const body = solve(
    h,
    source.height,
    heightRate,
    0.9 - 0.085 * energy + 0.09 * caught,
    (source.height - h) * heightRate * speedY * (0.245 + 0.98 * caught),
  )
  // A high-energy throw compresses the icon. The impulse peaks after
  // the width spring takes up the initial gap, then decays with its speed.
  const age = (ms * stiffness) / 1000
  // A large shared surface cannot contract like a small springboard icon.
  const compact = 1 - range(source.width / dest.width, 0.22, 0.4)
  const compression =
    compact * 0.53 * energy ** 2 * (1 - caught) * ((age / 4.4) * Math.exp(1 - age / 4.4)) ** 4
  const width = Math.max(source.width * 0.38, far - source.width * compression)
  const height = Math.max(source.height * 0.38, body - source.height * compression)
  // A caught opening has stored stretch. As it contracts the spans
  // converge sooner, while the center of the card keeps travelling.
  const relax = caught * (1 - Math.exp(-age * age)) * 0.22
  const bend = clamp((far - near) / Math.max(1, far), 0, 0.36) * (1 - relax)
  const lean = sign * bend + (handLean - sign * Math.abs(handLean)) * Math.exp(-age)
  const ratio = width / source.width
  const join = 1 - Math.exp(-age * age * 4)
  const handoff = clamp((Math.log(ratio) - mix(0, Math.log(2.68), caught)) / mix(0.4, 0.19, caught))
  return {
    ...origin,
    x: px - width / 2,
    y: py - height / 2,
    width,
    height,
    lean,
    widthProgress: (width - source.width) / Math.max(1, dest.width - source.width),
    content: mix(held.content, handoff, join),
    corner: mix(held.corner, range(ratio, 1, 3.2), join),
  }
}

// Standalone controller for consumers without the playground's timeline.
export function useAppLauncher<T extends HTMLElement = HTMLDivElement>(
  options: MotionOptions & { initialOpen?: boolean; startRegion?: number } = {},
) {
  const [open, setOpen] = useState(!!options.initialOpen)
  const [held, seek] = useState<number>()
  const [velocity, release] = useState(0)
  const state = useMotionState(
    +open,
    { ...(open ? presets.launch : presets.close), ...options },
    held,
    velocity,
  )
  const swipe = useAppSwipe<T>({
    enabled: open,
    startRegion: options.startRegion,
    progress: state.position,
    releaseSpring: {
      response: options.response ?? presets.close.response,
      damping: options.damping ?? presets.close.damping,
    },
    onProgress: seek,
    onRelease: (next, v) => {
      release(v)
      setOpen(next)
      seek(undefined)
    },
  })
  function launch() {
    swipe.restart(state.position)
    seek(undefined)
    release(0)
    setOpen(true)
  }
  return {
    open,
    launch,
    close: () => {
      swipe.restart()
      seek(undefined)
      release(0)
      setOpen(false)
    },
    bind: swipe.bind,
    dragged: swipe.dragged,
    transition: {
      open,
      progress: state.position,
      velocity: state.velocity,
      gesture: swipe.gesture,
      reducedMotion: options.reducedMotion,
    },
  }
}
