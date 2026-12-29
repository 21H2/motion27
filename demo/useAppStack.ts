import { useLayoutEffect, useState } from 'react'
import { sampleSpring, type AppGesture, type Spring, type State } from '../src'

type Flight<T> = State & { item: T; gesture?: AppGesture; open: boolean }

// Each departing surface keeps its own source, children, gesture and velocity.
// The foreground player stays free to start at another icon immediately.
export function useAppStack<T>(current: Flight<T>, spring: Spring, speed: number, reduced: boolean) {
  const [leaving, setLeaving] = useState<Flight<T>[]>([])
  const moving = leaving.length > 0
  useLayoutEffect(() => {
    if (!moving) return
    if (reduced) {
      setLeaving([])
      return
    }
    if (!speed) return
    let last = performance.now()
    let frame: number
    const step = (now: number) => {
      const elapsed = Math.max(0, now - last) * speed
      last = Math.max(last, now)
      setLeaving((list) =>
        list.flatMap((flight) => {
          const pose = sampleSpring(elapsed, spring, flight, 0)
          return pose.position <= 0.001 ? [] : [{ ...flight, ...pose }]
        }),
      )
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [moving, speed, reduced, spring])

  function activate(matches: (item: T) => boolean) {
    if (matches(current.item)) return current
    const returning = leaving.find((flight) => matches(flight.item))
    const next = leaving.filter((flight) => flight !== returning)
    if (current.position > 0.001 && !reduced) {
      next.push({ ...current, open: false, velocity: Math.min(0, current.velocity) })
    }
    setLeaving(next)
    return returning
  }
  return { activate, flights: [...leaving, current] }
}
