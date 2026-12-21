import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type ReactNode,
  type ButtonHTMLAttributes,
} from 'react'
import { clamp, mix, range, useTransitionProgress, type MotionProps } from './spring.js'
import { dropGeometry } from './geometry.js'
import { RefractionLens } from './lens.js'
import { useInert } from './dom.js'

export type GlassDropProps = MotionProps & {
  /** Horizontal start as a percentage of the containing surface. */
  originX?: number
  /** Diameter in CSS pixels when settled. */
  size?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
  label?: string
  reflection?: ReactNode
}

/** A top-edge liquid glass reveal. Its layout box is constant throughout the flight. */
export function GlassDrop({
  originX = 50,
  size = 90.5,
  className = '',
  style,
  children,
  label = 'Assistant',
  reflection,
  ...props
}: GlassDropProps) {
  const ref = useRef<HTMLDivElement>(null)
  useInert(ref, !props.open)
  const p = clamp(useTransitionProgress('siri', props))
  const shape = dropGeometry(p)
  const ratio = Math.max(0.001, shape.diameter / 90.5)
  const scale = size / 90.5
  const x = mix(clamp(originX, 5, 95), 50, range(p, 0.43, 1))
  const filterId = 'm27-drop-' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <div
      className={'m27-glass-drop ' + className}
      ref={ref}
      role="status"
      aria-label={label}
      aria-hidden={!props.open}
      style={
        {
          ...style,
          left: x + '%',
          width: 160,
          height: 140,
          visibility: p <= 0 ? 'hidden' : undefined,
          transform: `translateX(-50%) scale(${scale})`,
          opacity: clamp(p * 48),
          '--m27-lens-x': x + 'cqw',
          '--m27-lens-y': (shape.bottom - shape.diameter / 2) * scale + 'px',
          '--m27-lens-inverse': 1 / Math.max(0.001, scale * ratio),
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 160 140" width="160" height="140" aria-hidden="true" className="m27-glass-shape">
        <defs>
          <linearGradient id={filterId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--m27-glass-tint, #293b4b)" stopOpacity=".86" />
            <stop offset="65%" stopColor="var(--m27-glass-tint, #293b4b)" stopOpacity=".38" />
            <stop offset="100%" stopColor="#e4f4ff" stopOpacity=".26" />
          </linearGradient>
        </defs>
        <path d={shape.d} fill={'url(#' + filterId + ')'} stroke="#d7efff" strokeOpacity={0.34} />
      </svg>
      <div className="m27-glass-mask" style={{ clipPath: `path("${shape.d}")` }}>
        <div
          className="m27-glass-ball"
          style={{
            transform: `translate3d(${80 - 45.25 * ratio}px,${shape.bottom - 90.5 * ratio}px,0) scale(${ratio})`,
          }}
        >
          <RefractionLens diameter={90.5}>{reflection}</RefractionLens>
          <div className="m27-glass-ball-optics" aria-hidden />
          <div className="m27-glass-content" style={{ opacity: range(p, 0.55, 1) }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

export type SearchRevealProps = MotionProps & {
  value: string
  onChange: (value: string) => void
  onDismiss: () => void
  onSubmit?: (value: string) => void
  placeholder?: string
  children?: ReactNode
  originX?: number
  className?: string
  style?: CSSProperties
  autoFocus?: boolean
  onVoice?: () => void
  keyboard?: ReactNode
}

/** The search input and result rows stay at their final layout dimensions. */
export function SearchReveal({
  value,
  onChange,
  onDismiss,
  onSubmit,
  placeholder = 'Search',
  children,
  originX = 50,
  className = '',
  style,
  autoFocus = true,
  onVoice,
  keyboard,
  ...props
}: SearchRevealProps) {
  const p = clamp(useTransitionProgress('search', props))
  const pad = props.device === 'ipad'
  const input = useRef<HTMLInputElement>(null)
  const ref = useRef<HTMLDivElement>(null)
  const visible = p > 0
  useInert(ref, !props.open)
  const previousFocus = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!props.open || !autoFocus || !visible) return
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    input.current?.focus({ preventScroll: true })
    return () => {
      if (previousFocus.current?.isConnected) previousFocus.current.focus({ preventScroll: true })
    }
  }, [props.open, autoFocus, visible])
  const width = pad ? range(p, 0.52, 0.96) : range(p, 0, 0.9)
  const reveal = range(p, 0.36, 1)
  const x = mix(clamp(originX, 5, 95), 50, range(p, 0, 0.88))
  return (
    <div
      className={'m27-search-reveal ' + className}
      aria-hidden={!props.open}
      ref={ref}
      style={{
        ...style,
        visibility: p <= 0 ? 'hidden' : undefined,
        opacity: clamp(p * 4),
        left: x + '%',
        transform: `translate3d(-50%,${mix(-78, 0, p)}px,0)`,
        clipPath: `inset(0 ${(1 - width) * 39}% ${(1 - reveal) * 78}% round 24px)`,
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onDismiss()
        }
      }}
    >
      <form
        className="m27-search-reveal-form"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit?.(value)
        }}
      >
        <input
          ref={input}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        <button
          type="button"
          aria-label={value ? 'Clear search' : 'Close search'}
          onClick={() => {
            if (value) {
              onChange('')
              input.current?.focus()
            } else onDismiss()
          }}
        >
          {value ? '×' : 'Esc'}
        </button>
        {onVoice && (
          <button type="button" onClick={onVoice} aria-label="Voice input">
            ◈
          </button>
        )}
      </form>
      <div className="m27-search-reveal-results" style={{ opacity: range(p, 0.62, 1) }}>
        {children}
      </div>
      {keyboard && (
        <div
          className="m27-search-reveal-keyboard"
          style={{ opacity: range(p, 0.68, 1), transform: `translateY(${(1 - p) * 100}%)` }}
        >
          {keyboard}
        </div>
      )}
    </div>
  )
}

export type MotionSwitchProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange' | 'children' | 'value'
> &
  Omit<MotionProps, 'open' | 'device'> & { checked: boolean; onChange: (value: boolean) => void }
export function MotionSwitch({
  checked,
  onChange,
  progress,
  response,
  damping,
  speed,
  reducedMotion,
  className = '',
  style,
  disabled,
  onClick,
  ...attributes
}: MotionSwitchProps) {
  const p = useTransitionProgress('switch', {
    open: checked,
    progress,
    response,
    damping,
    speed,
    reducedMotion,
  })
  const q = clamp(p)
  return (
    <button
      {...attributes}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className={'m27-switch ' + className}
      style={style}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) onChange(!checked)
      }}
    >
      <span aria-hidden className="m27-switch-fill" style={{ opacity: q }} />
      <span
        aria-hidden
        className="m27-switch-thumb"
        style={{ transform: `translateX(${p * 20}px) scaleX(${1 + 0.16 * Math.sin(q * Math.PI)})` }}
      />
    </button>
  )
}

export type AssistantPhase = 'listening' | 'thinking' | 'answer'
export type AssistantRevealProps = GlassDropProps & {
  phase?: AssistantPhase
  level?: number
}

/** A compact activity or a wide-profile drop, followed by an independent fixed-size reply. */
export function AssistantReveal({
  phase = 'listening',
  level = 0.24,
  children,
  reflection,
  originX,
  className = '',
  ...props
}: AssistantRevealProps) {
  const { open, device } = props
  const p = useTransitionProgress('siri', props)
  const answering = phase === 'answer'
  const reply =
    clamp(p) *
    useTransitionProgress('popover', {
      ...props,
      open: open && answering,
      progress: undefined,
    })
  const replyRef = useRef<HTMLDivElement>(null)
  useInert(replyRef, !open || !answering)
  const energy = clamp(level)
  const activity = (
    <span
      className={'m27-assistant-activity ' + (phase === 'thinking' ? 'thinking' : '')}
      aria-hidden
      data-pulse={open && !answering && !props.reducedMotion && props.speed !== 0 && energy > 0}
      style={{ '--m27-energy': energy } as CSSProperties}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <i
          key={i}
          style={{
            transform: `scaleY(${phase === 'thinking' ? 0.35 : 0.35 + energy * (1 + Math.sin(i * 1.2) * 0.7)})`,
          }}
        />
      ))}
    </span>
  )
  return (
    <div
      className={'m27-layer m27-assistant-reveal ' + className}
      style={{ visibility: p <= 0 ? 'hidden' : undefined }}
      role="status"
      aria-label={phase}
      aria-hidden={!open}
    >
      {device === 'ipad' ? (
        <GlassDrop
          {...props}
          open={open && !answering}
          progress={p * (1 - clamp(reply))}
          originX={originX}
          reflection={reflection}
        >
          {activity}
        </GlassDrop>
      ) : (
        <div
          className="m27-compact-assistant"
          style={{
            transform: `translate3d(-50%,${(1 - clamp(p)) * -60}px,0) scale(${0.75 + 0.25 * clamp(p)})`,
            opacity: clamp(p) * (1 - clamp(reply)),
          }}
        >
          {activity}
        </div>
      )}
      <div
        ref={replyRef}
        className="m27-assistant-reply"
        aria-hidden={!answering || !open}
        style={{
          visibility: reply <= 0 ? 'hidden' : undefined,
          opacity: clamp(reply),
          transform: `translate3d(-50%,${(1 - clamp(reply)) * -24}px,0) scale(${0.88 + 0.12 * clamp(reply)})`,
        }}
      >
        {children}
      </div>
    </div>
  )
}
