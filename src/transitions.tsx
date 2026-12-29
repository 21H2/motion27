import {
  useEffect,
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
  type ReactNode,
  type HTMLAttributes,
} from 'react'
import {
  clamp,
  range,
  mix,
  useTransitionProgress,
  type MotionProps,
  type Preset,
  type Device,
} from './spring.js'

type Content = MotionProps & { children: ReactNode; className?: string; style?: CSSProperties }
import { useInert } from './dom.js'
import { calibration } from './calibration.js'
import { cornerFlight } from './corners.js'
import { cornerRadius, edgeBlur } from './renderMath.js'
import { Warp } from './warp.js'
import { swipeGeometry, swipeOrigin, type AppGesture } from './swipe.js'
import { useMotionState, springFor } from './spring.js'
import { appGeometry, appBackdrop, isDockSource, type Rect } from './geometry.js'
/** Visual bounds of a shared surface, independent of its fixed DOM layout. */
export type AppMorphFrame = {
  width: number
  height: number
  progress: number
  layoutWidth: number
  layoutHeight: number
}
export type LaunchProps = Omit<Content, 'children'> & {
  /** A render function keeps one live surface from the widget to the full app. */
  children: ReactNode | ((frame: AppMorphFrame) => ReactNode)
  source: RefObject<HTMLElement | null>
  icon?: ReactNode
  /** Fill the moving outline, or preserve the icon aspect inside it. */
  iconFit?: 'fill' | 'contain'
  radius?: number
  sourceRadius?: number
  destination?: Rect
  backdrop?: boolean
  /** Optional Home Screen layer, centered on the transition viewport. */
  home?: RefObject<HTMLElement | null>
  /** Complete Home Screen scene for scaled hosts with backdrop sampling artifacts. */
  scene?: RefObject<HTMLElement | null>
  wallpaper?: RefObject<HTMLElement | null>
  dock?: boolean
  returning?: boolean
  gesture?: AppGesture
  velocity?: number
  motionBlur?: number
  cornerLag?: number
  /** Fixed destination layout uses transforms for the animated visual bounds. */
  layout?: 'fixed' | 'measured'
  /** Retain child state after the transition is closed. Defaults to true with fixed layout. */
  keepMounted?: boolean
}
const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
// Overlapping windows share one filtered background. Take the strongest
// blur and dim independently so the old window cannot flash the scene clear
// or compound the next window's dimming when it unmounts.
type Exposure = { blur: number; dim: number }
const sceneFilters = new WeakMap<HTMLElement, { saved: string; active: Set<Exposure> }>()
function exposeScene(el: HTMLElement, exposure: Exposure) {
  const scene = sceneFilters.get(el) ?? { saved: el.style.filter, active: new Set<Exposure>() }
  sceneFilters.set(el, scene)
  scene.active.add(exposure)
  const paint = () => {
    let blur = 0,
      dim = 0
    for (const layer of scene.active) {
      blur = Math.max(blur, layer.blur)
      dim = Math.max(dim, layer.dim)
    }
    el.style.filter = `blur(${blur}px) brightness(${1 - dim})`
  }
  paint()
  return () => {
    scene.active.delete(exposure)
    if (scene.active.size) paint()
    else {
      el.style.filter = scene.saved
      sceneFilters.delete(el)
    }
  }
}

export function AppTransition({
  source,
  children,
  icon,
  iconFit = 'fill',
  radius,
  sourceRadius,
  destination,
  backdrop = true,
  home,
  wallpaper,
  scene,
  dock,
  returning,
  gesture,
  velocity,
  motionBlur = 1,
  cornerLag = 1,
  layout = 'fixed',
  keepMounted = layout === 'fixed',
  className = '',
  style,
  ...props
}: LaunchProps) {
  const frame = useRef<HTMLDivElement>(null)
  useInert(frame, !props.open)
  const [boxes, set] = useState<{
    start: Rect
    end: Rect
    iconRadius?: number
    windowRadius?: number
    fill?: string
  }>()
  const base = springFor(props.open ? 'launch' : 'close', props.device, props.open)
  const motion = useMotionState(
    +props.open,
    { ...props, response: props.response ?? base.response, damping: props.damping ?? base.damping },
    props.progress,
  )
  const p = motion.position
  const live = gesture && p > 0 && p < 1 ? gesture : undefined
  const morph = typeof children === 'function'
  const hideSource = morph || !!icon
  const fixed = layout === 'fixed'
  useLayout(() => {
    const host = frame.current,
      el = source.current
    if (!host || !el) return
    const measure = () => {
      const a = el.getBoundingClientRect(),
        b = host.getBoundingClientRect()
      if (!b.width || !b.height || !a.width || !a.height) return
      const sx = host.clientWidth / b.width,
        sy = host.clientHeight / b.height
      const zoom = home?.current?.contains(el) ? parseFloat(home.current.style.scale) || 1 : 1
      const w = (a.width * sx) / zoom,
        h = (a.height * sy) / zoom
      const tile = el.firstElementChild instanceof HTMLElement ? el.firstElementChild : null
      const css = getComputedStyle(el)
      const child = tile ? getComputedStyle(tile) : null
      const iconRadius =
        cornerRadius(css.borderTopLeftRadius, w, h) ??
        cornerRadius(child?.borderTopLeftRadius ?? '', w, h)
      const fill = [css.backgroundColor, child?.backgroundColor].find(
        (c) => c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent',
      )
      let windowRadius: number | undefined
      for (let parent = host.parentElement; parent && !windowRadius; parent = parent.parentElement) {
        if (parent.clientWidth !== host.clientWidth || parent.clientHeight !== host.clientHeight) break
        windowRadius = cornerRadius(
          getComputedStyle(parent).borderTopLeftRadius,
          host.clientWidth,
          host.clientHeight,
        )
      }
      set({
        iconRadius,
        windowRadius,
        fill,
        start: {
          x: ((a.x - b.x - b.width / 2) / zoom + b.width / 2) * sx,
          y: ((a.y - b.y - b.height / 2) / zoom + b.height / 2) * sy,
          width: w,
          height: h,
        },
        end: { x: 0, y: 0, width: host.clientWidth, height: host.clientHeight },
      })
    }
    measure()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : undefined
    observer?.observe(host)
    observer?.observe(el)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [source, home, props.open])
  const a = boxes?.start,
    b = destination ?? boxes?.end
  // Once a flight starts, a reversal retraces that path until it reaches
  // either endpoint. Switching paths partway would teleport the window.
  const direction = useRef(props.open)
  const opening =
    p <= 0 ? true : p >= 1 ? false : returning === undefined ? direction.current : !returning
  useLayout(() => {
    direction.current = opening
  }, [opening])
  const fromDock = dock ?? (!!a && !!b && isDockSource(a, b))
  const pose =
    a && b
      ? live
        ? swipeGeometry(a, b, p, fromDock, live)
        : appGeometry(a, b, p, opening, fromDock)
      : undefined
  const bg = appBackdrop(p, opening, fromDock, b?.width)
  if (a && b && pose && (opening || live)) {
    // The same visible geometry always produces the same scene. No change
    // of clock, filter or zoom on pointer up, cancellation or re-entry.
    const cover = clamp((pose.width - a.width) / (b.width - a.width || 1))
    const lift = clamp((pose.height - a.height) / (b.height - a.height || 1))
    const travel = Math.hypot((pose.x - a.x) / b.width, (pose.y - a.y) / b.height)
    const side = fromDock ? range(Math.abs((a.x + a.width * 0.5 - b.x) / b.width - 0.5), 0.14, 0.32) : 0
    const t = range(cover, 0.3, 0.54)
    const coverage = side * t * t * (3 - 2 * t)
    const initial = appBackdrop(live?.origin ?? p, true, fromDock, b.width)
    initial.dim = mix(initial.dim, 0.49, coverage)
    initial.blur = mix(initial.blur, Math.max(initial.blur, b.width * calibration.dock.blur), coverage)
    const depth = clamp(Math.sqrt(cover * lift) + 0.24 * travel)
    const startWidth = live ? swipeOrigin(a, b, fromDock, live).width : pose.width
    const remaining = clamp((pose.width - a.width) / Math.max(1, startWidth - a.width))
    const release = live ? 1 - remaining ** 2 * Math.exp(-live.pull * 8) : 0
    const recovery = appBackdrop(depth, false, fromDock, b.width)
    if (live) {
      // Use the current fractional coverage for the icon's final approach.
      const light = clamp(0.7 * cover + 0.3 * lift)
      recovery.dim = light * (fromDock ? 0.51 : 0.34)
      recovery.homeScale = 1 - 0.11 * depth ** 4
      recovery.wallpaperScale = 1 + 0.155 * (1 - (1 - depth) ** 4)
      recovery.blur =
        b.width *
        (fromDock ? calibration.dock.blur : calibration.grid.blur) *
        Math.sqrt(depth) *
        range(depth, 0, 0.17)
      if (live.phase === 'cancelled' || live.reopen != null) {
        const q = range(p, live.reopen ?? live.progress, 1)
        for (const key of Object.keys(bg) as (keyof typeof bg)[])
          initial[key] = mix(initial[key], bg[key], q)
      }
    }
    for (const key of Object.keys(bg) as (keyof typeof bg)[])
      bg[key] = mix(initial[key], recovery[key], release)
  }
  // The window can be almost icon-sized while still a long way from
  // its target. Use its center as well as both spans, in viewport units.
  // The same pose must keep its focus when caught or reversed.
  if (a && b && pose && (!props.open || live)) {
    const extent = Math.max(
      (pose.width - a.width) / Math.max(1, b.width - a.width),
      (pose.height - a.height) / Math.max(1, b.height - a.height),
    )
    const offset = Math.hypot(
      (pose.x - a.x + (pose.width - a.width) / 2) / b.width,
      (pose.y - a.y + (pose.height - a.height) / 2) / b.height,
    )
    const distance = Math.max(extent, offset)
    const t = range(distance, 0.008, 0.15)
    const strength = t * t * (3 - 2 * t)
    if (live) {
      // An early catch has very little expansion but still lifts off the
      // grid. Blend in the measured defocus over the first few points.
      const lift = 1 - Math.exp(-live.pull * 85)
      const peak = b.width * (fromDock ? calibration.dock.blur : calibration.grid.blur)
      const focus = peak * Math.sqrt(range(distance, 0, 0.34))
      bg.blur = mix(bg.blur, Math.max(bg.blur, focus), lift)
    }
    bg.blur *= strength
    bg.dim *= strength
    bg.homeScale = mix(1, bg.homeScale, strength)
    bg.wallpaperScale = mix(1, bg.wallpaperScale, strength)
  }
  // Hand back to the native-size source rather than leaving a filtered,
  // downsampled copy of the icon visible for the spring's subpixel tail.
  const landed =
    !props.open &&
    a &&
    pose &&
    hideSource &&
    (morph || pose.content < 0.02) &&
    Math.max(
      Math.abs(pose.x - a.x),
      Math.abs(pose.y - a.y),
      Math.abs(pose.width - a.width),
      Math.abs(pose.height - a.height),
      Math.abs(pose.lean * pose.width),
    ) < 0.75
  const busy = !landed && (p > 0 || props.open)
  useLayout(() => {
    const el = source.current
    if (!busy || !el || !hideSource || !boxes) return
    const old = el.style.opacity
    const inactive = el.inert
    const restoreFocus = el.contains(document.activeElement)
    el.style.opacity = '0'
    el.inert = props.open || inactive
    return () => {
      el.style.opacity = old
      el.inert = inactive
      if (restoreFocus && el.isConnected && document.activeElement === document.body) {
        el.focus({ preventScroll: true })
      }
    }
  }, [busy, source, hideSource, !!boxes, props.open])
  useLayout(() => {
    const el = home?.current
    if (!el || !busy || !backdrop || !fromDock) return
    const old = el.style.scale
    el.style.scale = String(bg.homeScale)
    return () => {
      el.style.scale = old
    }
  }, [home, busy, backdrop, fromDock, bg.homeScale])
  useLayout(() => {
    const el = wallpaper?.current
    if (!el || !busy || !backdrop || !fromDock) return
    const old = el.style.scale
    el.style.scale = String(bg.wallpaperScale)
    return () => {
      el.style.scale = old
    }
  }, [wallpaper, busy, backdrop, fromDock, bg.wallpaperScale])
  const filter = 'blur(' + bg.blur + 'px)'
  const filtering = backdrop && busy && (p < 1 || !!destination) && (bg.blur > 0.05 || bg.dim > 0.001)
  useLayout(() => {
    const el = scene?.current
    if (!el || !filtering) return
    return exposeScene(el, { blur: bg.blur, dim: bg.dim })
  }, [filtering, bg.blur, bg.dim, scene])
  return (
    <div
      ref={frame}
      className={fixed ? 'm27-layer m27-layer-fixed' : 'm27-layer'}
      aria-hidden={!props.open}
      style={{ visibility: !busy ? 'hidden' : undefined }}
    >
      {filtering && !scene && (
        <div
          aria-hidden
          className="m27-backdrop"
          style={{
            position: 'absolute',
            inset: 0,
            backdropFilter: filter,
            WebkitBackdropFilter: filter,
            background: 'rgba(0,0,0,' + bg.dim + ')',
          }}
        />
      )}
      {a &&
        b &&
        (busy || keepMounted) &&
        pose &&
        (() => {
          const { corner } = pose
          const fade = morph ? 1 : pose.content
          const {
            x,
            y,
            width: w,
            height: h,
            anchor,
            lean,
            roundness,
          } = cornerFlight(a, b, pose, opening, cornerLag, live)
          const held = live?.phase === 'held'
          // Project a short exposure from the current pose. A paused timeline
          // has zero velocity. Held input is already in viewport units/s.
          const shutter = props.reducedMotion ? 0 : clamp(motionBlur, 0, 3)
          const dt = 1 / 60 / 20
          const dp = (velocity ?? motion.velocity) * dt
          const next = clamp(p + dp)
          const adjacent =
            !shutter || p <= 0 || p >= 1
              ? pose
              : held
                ? { ...pose, x: x + live.vx * b.width * dt, y: y - live.vy * b.height * dt }
                : !dp
                  ? pose
                  : live
                    ? swipeGeometry(a, b, next, fromDock, live)
                    : appGeometry(a, b, next, opening, fromDock)
          const { blurX, blurY } = edgeBlur(pose, adjacent, shutter)
          const iconScale = Math.min(w / a.width, h / a.height)
          const iconW = iconFit === 'fill' ? w : a.width * iconScale
          const iconH = iconFit === 'fill' ? h : a.height * iconScale
          const r = mix(
            sourceRadius ?? boxes?.iconRadius ?? Math.min(a.width, a.height) * calibration.iconRadius,
            radius ??
              (!destination ? boxes?.windowRadius : undefined) ??
              (props.device === 'ipad'
                ? Math.min(a.width, a.height) * calibration.iconRadius
                : Math.min(b.width, b.height) * calibration.windowRadius),
            corner,
          )
          // A web panel can have a small final radius. Keep the shoulder
          // rounded at peak pull even when the destination has square corners.
          const shoulder =
            Math.min(w, h) *
            calibration.dock.round *
            range(Math.abs(lean), 0, 0.24) *
            (1 - 0.15 * range(h / w, 1, 1.5))
          const scale = Math.max(w / b.width, h / b.height)
          const interrupted = live ? 1 - range(live.origin, 0.76, 0.99) : Number(opening)
          const scaleY = mix(
            scale,
            h / b.height,
            range(w / b.width, mix(0.51, 0.83, interrupted), mix(0.56, 0.92, interrupted)),
          )
          return (
            <Warp
              radius={Math.max(r * roundness, shoulder)}
              {...{ x, y, w, h, lean, anchor, blurX, blurY }}
              layout={fixed ? b : undefined}
              interactive={props.open}
            >
              <div
                className={'m27-clip ' + className}
                data-dock={fromDock || undefined}
                style={{
                  backgroundColor:
                    icon &&
                    fade < 1 &&
                    style?.background === undefined &&
                    style?.backgroundColor === undefined
                      ? 'var(--m27-icon-fill,' + (boxes?.fill ?? '#15151a') + ')'
                      : undefined,
                  ...style,
                  width: fixed ? b.width : w,
                  height: fixed ? b.height : h,
                  left: 0,
                  top: 0,
                  borderRadius: fixed ? undefined : Math.abs(lean) > 0.001 ? r * 0.47 : r,

                  pointerEvents: props.open ? 'auto' : 'none',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    width: b.width,
                    height: b.height,
                    left: '50%',
                    top: 0,
                    transformOrigin: 'top center',
                    transform: fixed
                      ? undefined
                      : 'translateX(-50%) scale(' + scale + ',' + scaleY + ')',
                    translate: fixed ? '-50% 0' : undefined,
                    opacity: icon ? fade : 1,
                  }}
                >
                  {typeof children === 'function'
                    ? children({
                        width: w,
                        height: h,
                        layoutWidth: fixed ? b.width : w,
                        layoutHeight: fixed ? b.height : h,
                        progress: clamp(
                          ((w - a.width) / (b.width - a.width || 1) +
                            (h - a.height) / (b.height - a.height || 1)) /
                            2,
                        ),
                      })
                    : children}
                </div>
                {icon && fade < 1 && (
                  <div
                    aria-hidden
                    className="m27-icon"
                    style={{
                      opacity: 1 - fade,
                      width: fixed ? a.width : iconW,
                      height: fixed ? a.height : iconH,
                      transform: fixed
                        ? `scale(${(iconW * b.width) / (w * a.width)},${(iconH * b.height) / (h * a.height)})`
                        : undefined,
                      margin: 'auto',
                      backgroundColor: boxes?.fill,
                    }}
                  >
                    {icon}
                  </div>
                )}
              </div>
            </Warp>
          )
        })()}
    </div>
  )
}
export type SurfaceKind = Exclude<Preset, 'expand' | 'launch' | 'close' | 'search' | 'siri'>
export function surfaceStyle(kind: SurfaceKind, p: number, device: Device = 'iphone'): CSSProperties {
  const pad = device === 'ipad',
    t = 1 - p,
    fade = clamp(p * 1.65)
  const zoom = (s: number, origin = 'center') => ({
    transform: 'scale(' + (1 - t * s) + ')',
    opacity: fade,
    transformOrigin: origin,
  })
  const slide = (x: number, y: number) => ({ transform: 'translate3d(' + x * t + '%,' + y * t + '%,0)' })
  switch (kind) {
    case 'switcher':
      return {
        transform:
          'translate(' +
          (pad ? 0 : p * 14) +
          '%,' +
          -p * 3 +
          '%) scale(' +
          (1 - p * (pad ? 0.55 : 0.31)) +
          ')',
        borderRadius: 36 * p,
      }
    case 'folder':
      return zoom(0.74)
    case 'island':
      return { ...zoom(0.66, 'top'), opacity: clamp(p * 3) }
    case 'control':
      return { ...zoom(0.14, 'top right'), translate: '0 ' + -t * 16 + '%' }
    case 'notification':
      return { ...slide(0, -155), opacity: fade }
    case 'sheet':
      return pad ? { ...zoom(0.08), translate: '0 ' + t * 12 + '%' } : slide(0, 110)
    case 'popover':
      return zoom(0.3, 'top right')
    case 'push':
      return slide(101, 0)
    case 'menu':
      return { ...zoom(0.27, 'top left'), filter: 'blur(' + Math.max(0, t * 5) + 'px)' }
    case 'alert':
      return zoom(-0.13)
    case 'keyboard':
    case 'dock':
      return slide(0, 125)
    case 'switch':
      return {
        transform:
          'translateX(' + p * 80 + '%) scaleX(' + (1 + 0.2 * Math.sin(clamp(p) * Math.PI)) + ')',
      }
    case 'window':
      return {
        transform: 'translate3d(' + p * 12 + '%,' + p * 4 + '%,0) scale(' + (1 - 0.31 * p) + ')',
        borderRadius: p * 24,
      }
    case 'menuBar':
      return { transform: 'translateX(' + -6 * t + 'px)', opacity: clamp(p) }
    case 'press':
      return { transform: `scale(${1 - 0.045 * p})` }
    case 'drawer':
      return { ...slide(-104, 0), opacity: fade }
    case 'tab':
      return { transform: `translateX(calc(var(--m27-travel,100%) * ${p}))` }
    case 'toast':
      return { ...slide(0, 125), opacity: fade }
    case 'disclosure':
      return { clipPath: `inset(0 0 ${100 * (1 - clamp(p))}% 0 round 12px)`, opacity: fade }
    case 'swipeAction':
      return { transform: `translateX(calc(var(--m27-travel,-88px) * ${p}))` }
    case 'unlock':
      return { transform: `translate3d(0,${-100 * p}%,0)`, opacity: clamp(t * 2) }
  }
}
export type MotionSurfaceProps = MotionProps &
  Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onAnimationEnd'> & {
    kind: SurfaceKind
    children?: ReactNode
    /** Override the visual pivot with any CSS transform-origin. */
    origin?: string
    /** For overlays. Defaults to hidden/inert when closed. */
    persistent?: boolean
    onRest?: (open: boolean) => void
  }
export const MotionSurface = forwardRef<HTMLDivElement, MotionSurfaceProps>(function MotionSurface(
  {
    kind,
    style,
    children,
    className,
    origin,
    persistent: retain,
    onRest,
    open,
    progress,
    device,
    response,
    damping,
    speed,
    reducedMotion,
    ...attributes
  },
  ref,
) {
  const p = useTransitionProgress(kind, {
    open,
    progress,
    device,
    response,
    damping,
    speed,
    reducedMotion,
  })
  const persistent =
    retain ?? ['switcher', 'window', 'switch', 'unlock', 'press', 'tab', 'swipeAction'].includes(kind)
  const element = useRef<HTMLDivElement>(null)
  useInert(element, !persistent && !open)
  useImperativeHandle(ref, () => element.current!, [])
  const endpoint = p === Number(open)
  const lastRest = useRef<boolean | undefined>(undefined)
  useEffect(() => {
    if (!endpoint) {
      lastRest.current = undefined
      return
    }
    if (lastRest.current !== open) {
      lastRest.current = open
      onRest?.(open)
    }
  }, [endpoint, open, onRest])
  return (
    <div
      {...attributes}
      ref={element}
      className={className}
      aria-hidden={persistent ? attributes['aria-hidden'] : !open}
      style={{
        ...style,
        ...surfaceStyle(kind, p, device),
        ...(origin ? { transformOrigin: origin } : {}),
        ...(!persistent && !open
          ? { pointerEvents: 'none', visibility: p <= 0 ? 'hidden' : undefined }
          : {}),
      }}
    >
      {children}
    </div>
  )
})
