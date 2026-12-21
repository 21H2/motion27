'use client'
import {
  Children,
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react'
import type {
  GlassScene as Renderer,
  GlassSurfaceHandle,
  SurfaceOptions,
  LensMachine,
} from '@moerat/liquid-glass'
import { clamp, useMotion, useReducedMotion } from './spring.js'
import { useIsomorphicLayout as useLayout, useInert } from './dom.js'

type Engine = typeof import('./glassEngine.js')
type Runtime = { renderer: Renderer; engine: Engine }
const RuntimeContext = createContext<Runtime | null>(null)
const Reduced = createContext<boolean | undefined>(undefined)
const Grouped = createContext(false)
const cx = (...items: (string | undefined | false)[]) => items.filter(Boolean).join(' ')
type Box = HTMLAttributes<HTMLDivElement>
export type GlassMaterial = 'clear' | 'regular'
export type GlassSceneProps = Box & {
  material?: GlassMaterial
  appearance?: 'light' | 'dark' | 'auto'
  tintAmount?: number | 'clear' | 'default' | 'tinted'
  specular?: boolean
  adaptive?: boolean
  backdrop?: string
  reducedMotion?: boolean
  renderer?: 'auto' | 'css'
}
export function GlassScene({
  material = 'regular',
  appearance = 'auto',
  tintAmount = 'default',
  specular = true,
  adaptive = true,
  backdrop,
  reducedMotion,
  renderer = 'auto',
  className,
  children,
  ...props
}: GlassSceneProps) {
  const root = useRef<HTMLDivElement>(null)
  const [runtime, set] = useState<Runtime | null>(null)
  const prefers = useReducedMotion(),
    reduce = reducedMotion ?? prefers
  const options = useMemo(
    () => ({ material, appearance, tintAmount, specular: specular && !reduce, adaptive, backdrop }),
    [material, appearance, tintAmount, specular, reduce, adaptive, backdrop],
  )
  useEffect(() => {
    let disposed = false,
      instance: Renderer | undefined
    set(null)
    if (renderer === 'css' || typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined')
      return
    import('./glassEngine.js')
      .then((engine) => {
        if (disposed || !root.current) return
        instance = engine.createGlassScene({ root: root.current, ...options })
        set({ engine, renderer: instance })
      })
      .catch(() => {
        if (!disposed) set(null)
      })
    return () => {
      disposed = true
      instance?.destroy()
    }
  }, [renderer])
  useLayout(() => {
    runtime?.renderer.configure(options)
  }, [runtime, options])
  return (
    <RuntimeContext.Provider value={runtime}>
      <Reduced.Provider value={reduce}>
        <div
          {...props}
          ref={root}
          data-tone={appearance}
          data-material={material}
          data-reduce={reduce}
          className={cx('m27g-scene', className)}
        >
          {children}
        </div>
      </Reduced.Provider>
    </RuntimeContext.Provider>
  )
}
export type GlassStyle = {
  radius?: number | 'capsule'
  material?: GlassMaterial
  tint?: string
  appearance?: 'light' | 'dark'
  specular?: boolean
  floating?: boolean
  labelsInGlass?: boolean
}
function useSurface(ref: RefObject<HTMLElement | null>, options: SurfaceOptions, enabled = true) {
  const rt = useContext(RuntimeContext)
  const [handle, setHandle] = useState<GlassSurfaceHandle | null>(null)
  const {
    material,
    tint,
    radius,
    appearance,
    specular,
    body,
    floating,
    labelsInGlass,
    overhang,
    lensHeight,
  } = options
  useLayout(() => {
    if (!rt || !enabled || !ref.current) {
      setHandle(null)
      return
    }
    const surface = rt.renderer.addSurface(ref.current, options)
    setHandle(surface)
    return () => surface.remove()
  }, [rt, enabled])
  useLayout(() => {
    handle?.update(options)
  }, [
    handle,
    material,
    tint,
    radius,
    appearance,
    specular,
    body,
    floating,
    labelsInGlass,
    overhang,
    lensHeight,
  ])
  return handle
}
export type GlassSurfaceProps = Box & GlassStyle
export const GlassSurface = forwardRef<HTMLDivElement, GlassSurfaceProps>(function GlassSurface(
  {
    radius = 24,
    material,
    appearance,
    floating,
    tint,
    specular,
    labelsInGlass,
    className,
    style,
    ...rest
  },
  ref,
) {
  const inner = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => inner.current!, [])
  useSurface(inner, { radius, material, appearance, floating, tint, specular, labelsInGlass })
  return (
    <div
      ref={inner}
      {...rest}
      className={cx('m27g-pane', floating && 'm27g-floating', className)}
      data-material={material}
      data-tone={appearance}
      style={
        {
          borderRadius: radius === 'capsule' ? 999 : radius,
          '--glass-tint': tint,
          ...style,
        } as CSSProperties
      }
    />
  )
})
type Selection<T> = { value?: T; defaultValue?: T; onValueChange?: (value: T) => void }
function useSelection<T>(props: Selection<T>, fallback: T) {
  const [inner, set] = useState(props.defaultValue ?? fallback)
  const value = props.value ?? inner
  return [
    value,
    (next: T) => {
      if (props.value === undefined) set(next)
      if (next !== value) props.onValueChange?.(next)
    },
  ] as const
}
export type GlassButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & GlassStyle
export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(function GlassButton(
  {
    radius = 'capsule',
    type = 'button',
    tint,
    material,
    appearance,
    specular,
    floating,
    labelsInGlass,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const inner = useRef<HTMLButtonElement>(null),
    group = useContext(Grouped)
  useImperativeHandle(ref, () => inner.current!, [])
  const surface = useSurface(
    inner,
    { radius, tint, material, appearance, specular, floating, labelsInGlass, overhang: 28 },
    !group,
  )
  const rt = useContext(RuntimeContext),
    reduce = useGlassReducedMotion()
  // Drive the optical outline separately from the button's hit area. Release
  // outside must still cancel a click, so do not capture the pointer here.
  useLayout(() => {
    if (!rt || !surface || group || reduce || props.disabled) return
    const { engine, renderer } = rt
    const el = surface.element
    const press = engine.createPressMachine()
    let tracking: number | undefined
    const measure = () => press.size(el.offsetWidth, el.offsetHeight)
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    measure()
    const stop = renderer.animate(
      (_, dt) => {
        const frame = press.advance(dt)
        surface.setShapes(frame.moving || press.pressed ? engine.pressShapes(frame, surface.radii) : [])
        return frame.moving
      },
      { movesLayout: false },
    )
    function start(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return
      tracking = e.pointerId
      press.press()
      renderer.requestFrame()
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', end)
      window.addEventListener('pointercancel', end)
      window.addEventListener('blur', end)
    }
    function move(e: PointerEvent) {
      if (tracking !== e.pointerId) return
      const { left, top } = el.getBoundingClientRect()
      press.move({ x: e.clientX - left, y: e.clientY - top })
      renderer.requestFrame()
    }
    function end(e?: Event) {
      if (e && 'pointerId' in e && tracking !== e.pointerId) return
      tracking = undefined
      if (press.pressed) {
        press.release()
        renderer.requestFrame()
      }
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('blur', end)
    }
    el.addEventListener('pointerdown', start)
    return () => {
      el.removeEventListener('pointerdown', start)
      end()
      resize.disconnect()
      stop()
      surface.setShapes([])
    }
  }, [surface, rt, group, reduce, props.disabled])
  return (
    <button
      {...props}
      ref={inner}
      type={type}
      data-material={material}
      data-tone={appearance}
      className={cx('m27g-button', !group && 'm27g-pane', className)}
      style={
        {
          borderRadius: radius === 'capsule' ? 999 : radius,
          '--glass-tint': tint,
          ...style,
        } as CSSProperties
      }
    >
      {children}
    </button>
  )
})
export function GlassHighlight({ style, ...rest }: Box) {
  return <div aria-hidden {...rest} className={cx('m27g-highlight', rest.className)} style={style} />
}
export function GlassGroup({
  spacing = 9,
  gap = 6,
  style,
  className,
  children,
  ...props
}: Box & { spacing?: number; gap?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const surface = useSurface(ref, { body: false, overhang: 14 })
  const rt = useContext(RuntimeContext)
  useLayout(() => {
    if (!surface || !rt) return
    const { engine } = rt
    const group = surface.element
    const draw = () => {
      const root = group.getBoundingClientRect()
      const pieces = [...group.querySelectorAll<HTMLElement>('[data-piece]')].flatMap((piece) => {
        const el = piece.querySelector('.m27g-button') ?? piece
        const { left, top, width, height } = el.getBoundingClientRect()
        const rect = { x: left - root.left, y: top - root.top, width, height }
        return width > 0
          ? [engine.shape('body', rect, engine.capsuleRadii(rect), { merge: spacing })]
          : []
      })
      surface.setShapes(pieces)
    }
    const observer = new ResizeObserver(draw)
    observer.observe(group)
    const changes = new MutationObserver((records) => {
      if (records.some((r) => !(r.target instanceof HTMLCanvasElement))) draw()
    })
    changes.observe(group, {
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
      childList: true,
    })
    draw()
    return () => {
      observer.disconnect()
      changes.disconnect()
    }
  }, [surface, rt, spacing])
  return (
    <div {...props} className={cx('m27g-group', className)} ref={ref} style={{ gap, ...style }}>
      <Grouped.Provider value>
        {Children.map(children, (child) => child != null && <span data-piece="">{child}</span>)}
      </Grouped.Provider>
    </div>
  )
}
function MorphPiece({
  index,
  progress,
  vertical,
  children,
}: {
  index: number
  progress: number
  vertical: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useInert(ref, index > 0 && progress < 0.8)
  const [distance, set] = useState(0)
  useLayout(() => {
    const el = ref.current!.parentElement!,
      root = el.parentElement!
    const measure = () => {
      const first = root.querySelector<HTMLElement>('[data-piece]')!
      set(vertical ? el.offsetTop - first.offsetTop : el.offsetLeft - first.offsetLeft)
    }
    const o = new ResizeObserver(measure)
    o.observe(root)
    measure()
    return () => o.disconnect()
  }, [vertical, index])
  return (
    <span
      ref={ref}
      style={{
        display: 'inline-flex',
        transform: 'translate' + (vertical ? 'Y' : 'X') + '(' + (progress - 1) * distance + 'px)',
        opacity: index ? clamp(progress * 3) : 1,
      }}
    >
      {children}
    </span>
  )
}
export function GlassMorph({
  expanded,
  orientation = 'horizontal',
  children,
  gap = 18,
  ...props
}: Box & {
  expanded: boolean
  orientation?: 'horizontal' | 'vertical'
  gap?: number
  spacing?: number
}) {
  const vertical = orientation === 'vertical'
  const progress = useMotion(+expanded, {
    response: 425,
    damping: 0.75,
    reducedMotion: useContext(Reduced),
  })
  return (
    <GlassGroup
      gap={gap}
      {...props}
      style={{ flexDirection: vertical ? 'column' : 'row', ...props.style }}
    >
      {Children.map(children, (child, index) => (
        <MorphPiece {...{ index, vertical, progress }}>{child}</MorphPiece>
      ))}
    </GlassGroup>
  )
}
export function GlassToolbar({ children, className, ...props }: GlassSurfaceProps) {
  const [mark, setMark] = useState<CSSProperties>({ opacity: 0 })
  const highlight = (el: EventTarget) => {
    const b = (el as HTMLElement).closest('button')
    if (b) setMark({ left: b.offsetLeft, width: b.offsetWidth, opacity: 1 })
  }
  const clear = () => setMark((s) => ({ ...s, opacity: 0 }))
  return (
    <GlassSurface
      radius="capsule"
      {...props}
      role="toolbar"
      className={cx('m27g-toolbar', className)}
      onPointerOver={(e) => highlight(e.target)}
      onFocus={(e) => highlight(e.target)}
      onPointerLeave={clear}
      onBlur={clear}
      onKeyDown={(e) => {
        const list = Array.from(
          e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
        ) as HTMLButtonElement[]
        const i = list.indexOf(e.target as HTMLButtonElement)
        const move = keyStep(e.key, i, list.length)
        if (move != null) {
          e.preventDefault()
          list[move]?.focus()
        }
      }}
    >
      <GlassHighlight style={mark} />
      <Grouped.Provider value>{children}</Grouped.Provider>
    </GlassSurface>
  )
}
export const GlassToolbarButton = GlassButton
export function GlassToolbarSeparator() {
  return <span className="m27g-divider" role="separator" />
}
export function GlassToolbarSpacer() {
  return <span style={{ flex: 1, minWidth: 14 }} />
}
function keyStep(key: string, i: number, n: number) {
  if (!n) return
  switch (key) {
    case 'Home':
      return 0
    case 'End':
      return n - 1
    case 'ArrowDown':
    case 'ArrowRight':
      return (i + 1) % n
    case 'ArrowUp':
    case 'ArrowLeft':
      return (i + n - 1) % n
  }
}

export type GlassOption = { value: string; label: string; icon?: ReactNode; disabled?: boolean }
export type GlassChoiceProps = Selection<string> &
  GlassStyle & {
    items: readonly GlassOption[]
    label: string
    className?: string
    style?: CSSProperties
  }
function Choices({
  items,
  label,
  className,
  style,
  material,
  tint,
  appearance,
  specular,
  radius = 'capsule',
  labelsInGlass = true,
  floating,
  profile,
  ...props
}: GlassChoiceProps & { profile: 'tabBar' | 'segmented' }) {
  const [value, choose] = useSelection(props, items.find((i) => !i.disabled)?.value ?? '')
  const selected = items.findIndex((i) => i.value === value && !i.disabled)
  const index = selected === -1 ? items.findIndex((i) => !i.disabled) : selected
  const bar = useRef<HTMLDivElement>(null)
  const rt = useContext(RuntimeContext),
    reduced = useGlassReducedMotion()
  const surface = useSurface(
    bar,
    {
      material,
      tint,
      appearance,
      specular,
      radius,
      labelsInGlass,
      floating,
      overhang: 36,
      lensHeight: 92,
    },
    index >= 0,
  )
  const lens = useRef<LensMachine | null>(null),
    pointer = useRef<number | null>(null)
  const [drag, setDrag] = useState<number>()
  const commitIndex = useRef(index)
  commitIndex.current = index
  const flags = items.map((i) => +!!i.disabled).join('')
  useLayout(() => {
    if (!rt || !surface || index < 0) return
    const { engine, renderer } = rt
    const node = surface.element
    function layout() {
      const segments = Array.from(node.querySelectorAll('button')).map((b) => ({
        x: b.offsetLeft,
        y: b.offsetTop,
        width: b.offsetWidth,
        height: b.offsetHeight,
      }))
      return {
        bar: { x: 0, y: 0, width: node.offsetWidth, height: node.offsetHeight },
        segments,
        disabled: items.map((i) => !!i.disabled),
        dpr: window.devicePixelRatio,
      }
    }
    let geometry = layout()
    const machine = engine.createLensMachine(geometry, index, { profile, reducedMotion: () => reduced })
    lens.current = machine
    const resize = new ResizeObserver(() => {
      geometry = layout()
      machine.layout(geometry)
      renderer.requestFrame()
    })
    resize.observe(node)
    const stop = renderer.animate(
      (now, dt) => {
        const frame = machine.advance(dt, now)
        surface.setShapes(
          engine.lensShapes(frame, {
            bar: radius,
            segment: null,
            restBar: geometry.bar,
            selectionColor: [0.05, 0.47, 1, 1],
          }),
        )
        return frame.moving
      },
      { movesLayout: false },
    )
    renderer.requestFrame()
    return () => {
      stop()
      resize.disconnect()
      lens.current = null
    }
  }, [rt, surface, profile, flags, reduced, radius, index >= 0])
  useLayout(() => {
    if (index >= 0) {
      lens.current?.select(index, !reduced)
      rt?.renderer.requestFrame()
    }
  }, [index, reduced, rt])
  const locate = (clientX: number, clientY: number) => {
    const root = bar.current!,
      rect = root.getBoundingClientRect(),
      x = clientX - rect.left
    const slot = Math.max(
      0,
      Math.min(items.length - 1, Math.floor(((x - 5) / Math.max(1, rect.width - 10)) * items.length)),
    )
    return { slot, x, y: clientY - rect.top }
  }
  function release(id: number, commit: boolean) {
    if (pointer.current !== id) return
    pointer.current = null
    const next = lens.current?.release(commit, performance.now()) ?? drag
    setDrag(undefined)
    if (commit && next != null && items[next] && !items[next].disabled) choose(items[next].value)
    if (props.value !== undefined)
      requestAnimationFrame(() => {
        if (pointer.current === null && commitIndex.current >= 0)
          lens.current?.select(commitIndex.current, !reduced)
      })
    rt?.renderer.requestFrame()
  }
  const tabs = profile === 'tabBar'
  return (
    <div
      ref={bar}
      role={tabs ? 'tablist' : 'radiogroup'}
      aria-label={label}
      className={cx('m27g-pane', 'm27g-choice', tabs && 'm27g-tabs', className)}
      style={{ borderRadius: radius === 'capsule' ? 999 : radius, ...style }}
      data-material={material}
      data-tone={appearance}
      data-drag={drag != null}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0 || pointer.current !== null) return
        const at = locate(e.clientX, e.clientY)
        if (!items[at.slot] || items[at.slot].disabled) return
        pointer.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        setDrag(at.slot)
        lens.current?.press(at.slot, at, performance.now())
        rt?.renderer.requestFrame()
      }}
      onPointerMove={(e) => {
        const at = locate(e.clientX, e.clientY)
        if (pointer.current === e.pointerId) {
          lens.current?.move(at)
          if (!items[at.slot]?.disabled) setDrag(at.slot)
        } else if (e.pointerType === 'mouse' && items.length) lens.current?.hover(at.slot)
        rt?.renderer.requestFrame()
      }}
      onPointerLeave={() => {
        lens.current?.hover(null)
        rt?.renderer.requestFrame()
      }}
      onPointerCancel={(e) => release(e.pointerId, false)}
      onLostPointerCapture={(e) => release(e.pointerId, false)}
      onPointerUp={(e) => release(e.pointerId, true)}
      onKeyDown={(e) => {
        const enabled = items.filter((i) => !i.disabled)
        const next = keyStep(
          e.key,
          enabled.findIndex((i) => i.value === items[index]?.value),
          enabled.length,
        )
        if (next == null) return
        e.preventDefault()
        choose(enabled[next].value)
        e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')[next]?.focus()
      }}
    >
      {index >= 0 && (
        <i
          aria-hidden
          className="m27g-choice-marker"
          style={{
            width: 'calc((100% - 10px) / ' + items.length + ')',
            transform: 'translateX(' + 100 * (drag ?? index) + '%)',
          }}
        />
      )}
      {items.map((opt, i) => (
        <button
          key={opt.value}
          role={tabs ? 'tab' : 'radio'}
          type="button"
          tabIndex={i === index ? 0 : -1}
          aria-checked={!tabs ? i === index : undefined}
          aria-selected={tabs ? i === index : undefined}
          disabled={opt.disabled}
          onClick={(e) => {
            if (!e.detail) choose(opt.value)
          }}
        >
          {opt.icon}
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  )
}
export function GlassTabBar(props: GlassChoiceProps) {
  return <Choices {...props} profile="tabBar" />
}
export function GlassSegmented(props: GlassChoiceProps) {
  return <Choices {...props} profile="segmented" />
}

function Thumb({ held, at, kind }: { held: boolean; at: number; kind: 'switch' | 'slider' }) {
  const ref = useRef<HTMLSpanElement>(null),
    rt = useContext(RuntimeContext)
  const surface = useSurface(ref, { body: false, material: 'clear', overhang: 22, lensHeight: 48 })
  const progress = useMotion(+held, { response: 270, damping: 0.72, reducedMotion: useContext(Reduced) })
  useLayout(() => {
    if (!rt || !surface) return
    const { offsetWidth: width, offsetHeight: height } = surface.element
    surface.setShapes(
      rt.engine.thumbShapes(
        { width, height },
        { progress: clamp(progress), stretch: 0, moving: held },
        false,
        kind,
      ),
    )
  }, [rt, surface, progress, held, kind, at])
  return (
    <span
      ref={ref}
      aria-hidden
      className="m27g-thumb"
      style={{ left: at * 100 + '%', '--lift': clamp(progress) } as CSSProperties}
    />
  )
}
export type GlassSliderProps = Selection<number> & {
  min?: number
  max?: number
  step?: number
  label: string
  name?: string
  disabled?: boolean
  tint?: string
  ticks?: boolean
  className?: string
}
export function GlassSlider({
  min = 0,
  max = 100,
  step = 1,
  label,
  name,
  disabled,
  tint,
  ticks,
  className,
  ...props
}: GlassSliderProps) {
  const [raw, set] = useSelection(props, min),
    [held, hold] = useState(false)
  const span = Math.max(0, max - min),
    at = span ? clamp((raw - min) / span) : 0
  const count = ticks && step > 0 && span > 0 ? Math.min(100, Math.floor(span / step) + 1) : 0
  return (
    <span
      className={cx('m27g-range', className)}
      style={{ '--fill': tint } as CSSProperties}
      data-disabled={disabled}
    >
      <span className="m27g-line">
        <i style={{ width: at * 100 + '%' }} />
        {Array.from({ length: count }, (_, i) => (
          <b key={i} style={{ left: (i / Math.max(1, count - 1)) * 100 + '%' }} />
        ))}
        <Thumb held={held && !disabled} at={at} kind="slider" />
      </span>
      <input
        type="range"
        aria-label={label}
        name={name}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={min + at * span}
        onChange={(e) => set(e.currentTarget.valueAsNumber)}
        onPointerDown={(e) => {
          if (e.button === 0) {
            hold(true)
            e.currentTarget.setPointerCapture(e.pointerId)
          }
        }}
        onLostPointerCapture={() => hold(false)}
        onBlur={() => hold(false)}
        onPointerUp={() => hold(false)}
        onPointerCancel={() => hold(false)}
      />
    </span>
  )
}
export function GlassSwitch({
  checked,
  defaultChecked,
  onCheckedChange,
  label,
  disabled,
  tint,
  name,
}: {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (value: boolean) => void
  label: string
  name?: string
  tint?: string
  disabled?: boolean
}) {
  const [on, toggle] = useSelection(
    { value: checked, defaultValue: defaultChecked, onValueChange: onCheckedChange },
    false,
  )
  const [drag, setDrag] = useState<number>()
  const pointer = useRef<{ x: number; id: number; start: number } | null>(null)
  const ignoreClick = useRef(false)
  const at = useMotion(+on, { response: 290, damping: 0.8, reducedMotion: useContext(Reduced) }, drag)
  function reset() {
    pointer.current = null
    setDrag(undefined)
  }
  return (
    <>
      <button
        type="button"
        className="m27g-switch"
        role="switch"
        aria-label={label}
        aria-checked={on}
        disabled={disabled}
        style={{ '--fill': tint ?? '#30d158', '--on': clamp(at) } as CSSProperties}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return
          pointer.current = { x: e.clientX, id: e.pointerId, start: at }
          ignoreClick.current = false
          e.currentTarget.setPointerCapture(e.pointerId)
          setDrag(at)
        }}
        onPointerMove={(e) => {
          const p = pointer.current
          if (p?.id !== e.pointerId) return
          const delta = e.clientX - p.x
          if (Math.abs(delta) > 3) ignoreClick.current = true
          if (ignoreClick.current) setDrag(clamp(p.start + delta / (e.currentTarget.offsetWidth - 36)))
        }}
        onPointerUp={(e) => {
          if (pointer.current?.id !== e.pointerId) return
          if (ignoreClick.current) toggle(at >= 0.5)
          reset()
        }}
        onPointerCancel={reset}
        onLostPointerCapture={reset}
        onClick={(e) => {
          if (!e.detail || !ignoreClick.current) toggle(!on)
          ignoreClick.current = false
        }}
      >
        <span>
          <Thumb kind="switch" held={drag != null} at={at} />
        </span>
      </button>
      {name && on && !disabled && <input type="hidden" name={name} value="on" />}
    </>
  )
}
export function GlassPageControl({
  count,
  maxVisible = 7,
  label = 'Page',
  ...props
}: Selection<number> & { count: number; maxVisible?: number; label?: string }) {
  const [v, set] = useSelection(props, 0)
  if (!Number.isSafeInteger(count) || count < 1) return null
  const n = Math.max(1, Math.min(count, maxVisible)),
    value = Math.max(0, Math.min(count - 1, v)),
    offset = Math.max(0, Math.min(count - n, value - Math.floor(n / 2)))
  return (
    <GlassSurface className="m27g-pages" radius="capsule">
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          data-current={offset + i === value}
          data-end={(i === 0 && offset > 0) || (i === n - 1 && offset + n < count)}
        />
      ))}
      <input
        type="range"
        aria-label={label}
        aria-valuetext={value + 1 + ' of ' + count}
        min={0}
        max={count - 1}
        value={value}
        onChange={(e) => set(+e.currentTarget.value)}
      />
    </GlassSurface>
  )
}
export type GlassColor = { hue: number; saturation: number }
export function GlassColorPicker({
  label = 'Color',
  ...props
}: Selection<GlassColor> & { label?: string }) {
  const [v, set] = useSelection(props, { hue: 210, saturation: 0.75 })
  const [held, hold] = useState(false)
  const radians = (v.hue * Math.PI) / 180
  const pick = (el: HTMLElement, x: number, y: number) => {
    const r = el.getBoundingClientRect()
    const dx = ((x - r.left) / r.width) * 2 - 1,
      dy = ((y - r.top) / r.height) * 2 - 1
    set({
      hue: ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360,
      saturation: clamp(Math.hypot(dx, dy)),
    })
  }
  return (
    <div
      className="m27g-wheel"
      role="group"
      aria-label={label}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        hold(true)
        e.currentTarget.setPointerCapture(e.pointerId)
        pick(e.currentTarget, e.clientX, e.clientY)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e.currentTarget, e.clientX, e.clientY)
      }}
      onLostPointerCapture={() => hold(false)}
    >
      <span
        className="m27g-dot"
        style={{
          left: 50 + Math.cos(radians) * 50 * v.saturation + '%',
          top: 50 + Math.sin(radians) * 50 * v.saturation + '%',
        }}
      >
        <Thumb kind="slider" held={held} at={0} />
      </span>
      <input
        aria-label={label + ' hue'}
        type="range"
        min={0}
        max={359}
        value={Math.round(v.hue)}
        onChange={(e) => set({ ...v, hue: +e.target.value })}
      />
      <input
        aria-label={label + ' saturation'}
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={v.saturation}
        onChange={(e) => set({ ...v, saturation: +e.target.value })}
      />
    </div>
  )
}

export function useGlassReducedMotion() {
  const local = useContext(Reduced),
    system = useReducedMotion()
  return local ?? system
}
type FieldProps = Selection<string> &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'defaultValue' | 'value' | 'onChange' | 'type' | 'children' | 'onSubmit'
  > & { label: string }
export const GlassSearchField = forwardRef<HTMLInputElement, FieldProps & { expandable?: boolean }>(
  function GlassSearchField(
    { expandable = false, label, value, defaultValue, onValueChange, placeholder = label, ...props },
    ref,
  ) {
    const [query, set] = useSelection({ value, defaultValue, onValueChange }, '')
    const [opened, open] = useState(!expandable || !!query)
    const input = useRef<HTMLInputElement>(null)
    useImperativeHandle(ref, () => input.current!, [])
    const visible = opened || !!query || !expandable
    const ratio = useMotion(+visible, {
      response: 380,
      damping: 0.9,
      reducedMotion: useGlassReducedMotion(),
    })
    const shell = useRef<HTMLDivElement>(null)
    const rt = useContext(RuntimeContext)
    const surface = useSurface(shell, { body: false, radius: 'capsule' })
    useLayout(() => {
      const node = shell.current!
      const draw = () => {
        const width = node.offsetHeight + (node.offsetWidth - node.offsetHeight) * clamp(ratio)
        if (rt && surface) {
          const rect = { x: 0, y: 0, width, height: node.offsetHeight }
          surface.setShapes([rt.engine.shape('body', rect, rt.engine.capsuleRadii(rect))])
        }
        node.style.setProperty('--cut', Math.max(0, node.offsetWidth - width) + 'px')
      }
      draw()
      const observer = new ResizeObserver(draw)
      observer.observe(node)
      return () => observer.disconnect()
    }, [rt, surface, ratio])
    return (
      <div className="m27g-field-slot">
        <div ref={shell} className="m27g-field m27g-pane m27g-search" data-collapsed={!visible}>
          <button
            type="button"
            aria-label={label}
            disabled={props.disabled}
            onClick={() => {
              open(true)
              requestAnimationFrame(() => input.current?.focus())
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="21"
              height="21"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              aria-hidden
            >
              <circle cx="10" cy="10" r="7" />
              <path d="M15 15l6 6" strokeLinecap="round" />
            </svg>
          </button>
          <input
            {...props}
            ref={input}
            tabIndex={visible ? 0 : -1}
            aria-hidden={!visible}
            style={{
              ...props.style,
              opacity: clamp(ratio * 1.6 - 0.6),
              pointerEvents: visible ? undefined : 'none',
            }}
            type="search"
            aria-label={label}
            value={query}
            placeholder={placeholder}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              props.onKeyDown?.(e)
              if (!e.defaultPrevented && e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                if (query) set('')
                else if (expandable) {
                  open(false)
                  e.currentTarget.parentElement?.querySelector('button')?.focus()
                }
              }
            }}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              disabled={props.disabled}
              onClick={() => {
                set('')
                input.current?.focus()
              }}
            >
              ×
            </button>
          )}
        </div>
      </div>
    )
  },
)
export const GlassComposer = forwardRef<
  HTMLInputElement,
  FieldProps & { onSend: (text: string) => void; sendLabel?: string }
>(function GlassComposer(
  {
    label,
    sendLabel = 'Send',
    onSend,
    value,
    defaultValue,
    onValueChange,
    placeholder = label,
    ...props
  },
  ref,
) {
  const [text, set] = useSelection({ value, defaultValue, onValueChange }, '')
  const send = () => {
    if (text.trim() && !props.disabled) {
      onSend(text.trim())
      set('')
    }
  }
  return (
    <GlassSurface radius="capsule" className="m27g-field m27g-compose">
      <input
        {...props}
        ref={ref}
        aria-label={label}
        value={text}
        placeholder={placeholder}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          props.onKeyDown?.(e)
          if (e.key === 'Enter' && !e.defaultPrevented && !e.nativeEvent.isComposing) {
            e.preventDefault()
            send()
          }
        }}
      />
      <button
        type="button"
        aria-label={sendLabel}
        disabled={!text.trim() || props.disabled}
        onClick={send}
      >
        ↑
      </button>
    </GlassSurface>
  )
})
export function GlassNotice({
  children,
  action,
  onDismiss,
  ...props
}: GlassSurfaceProps & { action?: { label: string; onClick: () => void }; onDismiss?: () => void }) {
  return (
    <GlassSurface radius="capsule" floating {...props} className={cx('m27g-notice', props.className)}>
      <span role="status">{children}</span>
      {action && (
        <button type="button" onClick={action.onClick}>
          {action.label}
        </button>
      )}
      {onDismiss && (
        <button type="button" aria-label="Dismiss notice" onClick={onDismiss}>
          ×
        </button>
      )}
    </GlassSurface>
  )
}
