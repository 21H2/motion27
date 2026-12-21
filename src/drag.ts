import { useRef, type PointerEvent } from 'react'
import { clamp } from './spring.js'
type Direction = 'up' | 'down' | 'left' | 'right'
export type DragOptions<T extends HTMLElement> = {
  /** Current visual position, including a partially completed spring. */
  progress: number
  /** Travel in local CSS pixels. */
  distance: number
  /** Direction of increasing progress. Return null to ignore a gesture. */
  direction: Direction | ((event: PointerEvent<T>) => Direction | null)
  onProgress: (position: number) => void
  /** Release velocity is measured in progress units per second. */
  onRelease: (open: boolean, velocity: number) => void
  onCancel?: () => void
  threshold?: number
}
type Track = {
  start: number
  vertical: boolean
  sign: number
  from: number
  scale: number
  id: number
  last: number
  time: number
  velocity: number
  position: number
}
export function useDragTransition<T extends HTMLElement = HTMLDivElement>({
  progress,
  distance,
  direction,
  onProgress,
  onRelease,
  onCancel,
  threshold = 0.5,
}: DragOptions<T>) {
  const track = useRef<Track | null>(null)
  const dragged = useRef(false)
  function onPointerDown(e: PointerEvent<T>) {
    if (e.button !== 0 || !e.isPrimary || track.current) return
    dragged.current = false
    const dir = typeof direction === 'function' ? direction(e) : direction
    if (!dir) return
    const vertical = dir === 'up' || dir === 'down'
    const from = vertical ? e.clientY : e.clientX
    const host = e.currentTarget,
      rect = host.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const scale = vertical ? host.offsetHeight / rect.height : host.offsetWidth / rect.width
    track.current = {
      start: progress,
      from,
      vertical,
      sign: dir === 'down' || dir === 'right' ? 1 : -1,
      scale,
      id: e.pointerId,
      last: from,
      time: e.timeStamp,
      velocity: 0,
      position: progress,
    }
  }
  function onPointerMove(e: PointerEvent<T>) {
    const d = track.current
    if (!d || e.pointerId !== d.id) return
    const coord = d.vertical ? e.clientY : e.clientX,
      delta = (coord - d.from) * d.scale * d.sign
    if (!dragged.current && Math.abs(delta) < 5) return
    if (!dragged.current) e.currentTarget.setPointerCapture(e.pointerId)
    dragged.current = true
    const travel = Math.max(1, distance)
    const dt = Math.max(4, e.timeStamp - d.time)
    d.velocity = 0.35 * d.velocity + (0.65 * (coord - d.last) * d.scale * d.sign) / (dt * travel)
    d.last = coord
    d.time = e.timeStamp
    d.position = clamp(d.start + delta / travel)
    onProgress(d.position)
  }
  function onPointerUp(e: PointerEvent<T>) {
    const d = track.current
    if (!d || e.pointerId !== d.id) return
    track.current = null
    if (!dragged.current) return
    const projected = e.timeStamp - d.time > 100 ? 0 : d.velocity * 110
    onRelease(d.position + clamp(projected, -0.65, 0.65) > threshold, clamp(projected / 0.11, -6, 6))
  }
  function cancel(e: PointerEvent<T>) {
    const d = track.current
    if (!d || d.id !== e.pointerId) return
    track.current = null
    if (!dragged.current) return
    if (onCancel) onCancel()
    else onRelease(d.start > threshold, 0)
  }
  return {
    bind: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
    },
    dragged,
  }
}
