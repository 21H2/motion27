import { useState } from 'react'
import { useDragTransition, type DragOptions } from './drag.js'
import { springFor, useMotionState, type MotionOptions, type Device, type Preset } from './spring.js'

export type MotionControllerOptions<T extends HTMLElement> = MotionOptions & {
  initialOpen?: boolean
  preset: Preset
  device?: Device
  distance?: number
  direction?: DragOptions<T>['direction']
  threshold?: number
}

/** One clock for buttons, controlled scrubbing, and interruptible pointer gestures. */
export function useMotionController<T extends HTMLElement = HTMLDivElement>({
  initialOpen = false,
  preset,
  device,
  distance = 180,
  direction = 'down',
  threshold,
  ...options
}: MotionControllerOptions<T>) {
  const [open, setOpen] = useState(initialOpen)
  const [held, seek] = useState<number>()
  const [releaseVelocity, setReleaseVelocity] = useState(0)
  const state = useMotionState(
    Number(open),
    { ...springFor(preset, device, open), ...options },
    held,
    releaseVelocity,
  )
  function animate(next: boolean, velocity = 0) {
    setOpen(next)
    setReleaseVelocity(velocity)
    seek(undefined)
  }
  const drag = useDragTransition<T>({
    progress: state.position,
    distance,
    direction,
    threshold,
    onProgress: seek,
    onRelease: animate,
  })
  return {
    open,
    progress: state.position,
    velocity: state.velocity,
    show: () => animate(true),
    hide: () => animate(false),
    toggle: () => animate(!open),
    seek,
    animate,
    bind: drag.bind,
    dragged: drag.dragged,
    transition: { open, progress: state.position, device, reducedMotion: options.reducedMotion },
  }
}
