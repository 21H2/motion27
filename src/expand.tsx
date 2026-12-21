'use client'
import {
  useId,
  useRef,
  useState,
  type ReactNode,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from 'react'
import { warpOutline } from './warp.js'
import { calibration } from './calibration.js'
import { useIsomorphicLayout } from './dom.js'
import { clamp, mix, range, useTransitionProgress, type MotionOptions } from './spring.js'

export type ExpandButtonProps = MotionOptions & {
  trigger: ReactNode
  label: string
  children: ReactNode | ((controls: { close: () => void }) => ReactNode)
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  progress?: number
  /** Non-modal, within the nearest positioned ancestor. */
  contained?: boolean
  buttonProps?: Omit<ComponentPropsWithoutRef<'button'>, 'children'>
  className?: string
  style?: CSSProperties
  radius?: number
  edgePull?: number
}

type Bounds = {
  dx: number
  dy: number
  sw: number
  sh: number
  width: number
  height: number
  radius: number
  fill: string
}

// Keep the silhouette and the type on separate layers. Heights follow the
// recording's measured width-to-height relation in both directions, so a
// reversal can retrace the same outline without switching keyframes.
function silhouette(b: Bounds, progress: number, radius: number, edgePull: number) {
  const { dx, dy, sw, sh, width, height } = b
  const t = clamp(progress)
  const { lag, pull, round } = calibration.dock
  const gain = clamp(edgePull, 0, 1.6)
  const py = progress / (1 + lag * gain * (1 - t))
  const w = Math.max(1, mix(sw, width, progress))
  const h = Math.max(1, mix(sh, height, py))
  const tx = dx * (1 - progress),
    ty = dy * (1 - py)
  const x = (width - w) / 2,
    y = (height - h) / 2
  // Pull the near edge in toward the actual trigger. Zero lateral travel
  // produces a symmetrical taper. All rows remain horizontal.
  const taper = Math.min(
    w * 0.32,
    Math.abs(w - sw),
    w * gain * pull * Math.sqrt(t) * (1 - t) * Math.min(1, (2 * Math.abs(dy)) / height),
  )
  const anchor = clamp(0.5 + dx / width)
  const r = Math.max(0, Math.min(h / 2, (w - taper) / 2, mix(b.radius, radius, t) + round * taper))
  const path = warpOutline(w, h, r, anchor, (-Math.sign(dy) * taper) / w, 1, 1, x, y)
  return {
    transform: `translate3d(${tx}px,${ty}px,0)`,
    clipPath: progress === 1 ? `inset(0 round ${radius}px)` : `path("${path}")`,
    '--m27-from': b.fill,
    '--m27-tint': 1 - range(t, 0, 0.74),
    '--m27-pad': Math.max(0, -x, -y) + 'px',
  } as CSSProperties
}

export function ExpandButton({
  trigger,
  label,
  children,
  open: external,
  defaultOpen = false,
  onOpenChange,
  contained = false,
  className = '',
  style,
  buttonProps,
  radius = 24,
  edgePull = 1,
  ...options
}: ExpandButtonProps) {
  const [local, setLocal] = useState(defaultOpen)
  const open = external ?? local
  const id = useId()
  const source = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const [bounds, setBounds] = useState<Bounds>()
  const progress = useTransitionProgress('expand', { ...options, open })
  const visible = open || progress !== 0
  const setOpen = (next: boolean) => {
    if (open === next) return
    if (external == null) setLocal(next)
    onOpenChange?.(next)
  }
  const close = () => setOpen(false)
  useIsomorphicLayout(() => {
    const button = source.current,
      box = panel.current,
      dialog = modal.current
    if (!button || !box || !visible) return
    const restore = button === document.activeElement || button.matches(':active')
    if (dialog && !dialog.open) dialog.showModal()
    const measure = () => {
      const a = button.getBoundingClientRect(),
        b = box.getBoundingClientRect()
      if (!b.width || !b.height) return
      const css = getComputedStyle(button)
      const sx = box.offsetWidth / b.width,
        sy = box.offsetHeight / b.height
      setBounds({
        dx: (a.left - b.left + (a.width - b.width) / 2) * sx,
        dy: (a.top - b.top + (a.height - b.height) / 2) * sy,
        sw: a.width * sx,
        sh: a.height * sy,
        width: box.offsetWidth,
        height: box.offsetHeight,
        radius: Math.min(
          button.offsetHeight / 2,
          button.offsetWidth / 2,
          parseFloat(css.borderTopLeftRadius) || 0,
        ),
        fill: css.backgroundColor,
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(button)
    observer.observe(box)
    window.addEventListener('resize', measure)
    const scroll = (event: Event) => {
      if (!(event.target instanceof Node && box.contains(event.target))) measure()
    }
    window.addEventListener('scroll', scroll, true)
    if (contained && restore) box.focus({ preventScroll: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', scroll, true)
      const inside = box.contains(document.activeElement)
      dialog?.close()
      if (inside && (restore || dialog)) button.focus({ preventScroll: true })
    }
  }, [visible, contained])
  const reveal = range(progress, 0.45, 0.94)
  const content = (
    <>
      <div aria-hidden className="m27-expand-dim" style={{ opacity: clamp(progress) }} onClick={close} />
      <div ref={panel} className={'m27-expand-box ' + className} tabIndex={-1} style={style}>
        <div
          className="m27-expand-mask"
          style={{
            ...(bounds && silhouette(bounds, progress, radius, edgePull)),
            opacity: bounds ? range(progress, 0, 0.12) : 0,
          }}
        >
          <div
            className="m27-expand-content"
            style={{
              opacity: reveal,
              transform: `translate3d(0,${(1 - reveal) * 12}px,0)`,
              pointerEvents: open ? undefined : 'none',
            }}
          >
            {typeof children === 'function' ? children({ close }) : children}
          </div>
        </div>
      </div>
    </>
  )
  return (
    <>
      <button
        type="button"
        {...buttonProps}
        ref={source}
        className={'m27-expand-trigger ' + (buttonProps?.className ?? '')}
        style={{ ...buttonProps?.style, ...(visible ? { opacity: 1 - range(progress, 0, 0.12) } : {}) }}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={id}
        onClick={(event) => {
          buttonProps?.onClick?.(event)
          if (!event.defaultPrevented) setOpen(!open)
        }}
      >
        {trigger}
      </button>
      {contained ? (
        <div
          className="m27-expand-host"
          id={id}
          role="dialog"
          aria-label={label}
          style={{ visibility: visible ? 'visible' : 'hidden' }}
          aria-hidden={!visible}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !event.defaultPrevented) {
              event.stopPropagation()
              close()
            }
          }}
        >
          {content}
        </div>
      ) : (
        <dialog
          ref={modal}
          id={id}
          className="m27-expand-host"
          aria-label={label}
          onCancel={(event) => {
            event.preventDefault()
            close()
          }}
        >
          {content}
        </dialog>
      )}
    </>
  )
}
