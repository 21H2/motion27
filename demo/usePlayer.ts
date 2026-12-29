import { flushSync } from 'react-dom'
import { useLayoutEffect, useRef, useState } from 'react'
import { sampleSpring, settleTime, clamp, type State, type Spring } from '../src'

type Frame = State & {
  scrubbing?: boolean
  time: number
  active: boolean
  running: boolean
  paused: boolean
}
const rest = (active: boolean): Frame => ({
  position: +active,
  velocity: 0,
  time: +active,
  active,
  running: false,
  paused: false,
})
export function usePlayer(
  config: Spring,
  ms: number,
  speed: number,
  reduce: boolean,
  reverse: Spring = config,
) {
  const [frame, set] = useState(() => rest(false))
  const current = useRef(frame)
  const started = useRef<number | null>(null)
  const publish = (next: Frame) => {
    current.current = next
    set(next)
  }
  const reset = (active = false) => publish(rest(active))
  function go(active: boolean, velocity?: number) {
    const f = current.current
    if (reduce || (f.position === +active && f.velocity === 0)) return reset(active)
    started.current = performance.now()
    publish({ ...f, velocity: velocity ?? f.velocity, active, running: true, paused: false })
  }
  function play() {
    const f = current.current
    if (f.running) publish({ ...f, running: false, paused: true })
    else go(f.paused ? f.active : !f.active)
  }
  function scrub(time: number) {
    if (time === 0 || time === 1) return reset(!!time)
    const sample = sampleSpring(ms * time, config)
    publish({ ...sample, time, scrubbing: true, active: true, running: false, paused: true })
  }
  function seek(position: number) {
    publish({
      ...current.current,
      scrubbing: false,
      position,
      time: clamp(position),
      running: false,
      paused: true,
      velocity: 0,
    })
  }
  useLayoutEffect(() => {
    if (!frame.running) return
    if (reduce) {
      reset(frame.active)
      return
    }
    const cfg = frame.active ? config : reverse
    const duration = frame.active ? ms : settleTime(reverse)
    let last = started.current ?? performance.now(),
      raf = 0
    started.current = null
    const run = (now: number) => {
      const f = current.current
      if (!f.running) return
      const elapsed = Math.max(0, now - last) * speed
      last = Math.max(last, now)
      const sample = sampleSpring(elapsed, cfg, f, +f.active)
      if (Math.abs(sample.position - Number(f.active)) < 0.001 && Math.abs(sample.velocity) < 0.025) {
        reset(f.active)
        return
      }
      const time = clamp(f.time + ((f.active ? 1 : -1) * elapsed) / duration)
      flushSync(() => publish({ ...f, ...sample, time }))
      raf = requestAnimationFrame(run)
    }
    raf = requestAnimationFrame(run)
    return () => cancelAnimationFrame(raf)
  }, [config, reverse, ms, frame.running, frame.active, reduce, speed])
  return { ...frame, speed, go, play, seek, scrub, reset }
}
