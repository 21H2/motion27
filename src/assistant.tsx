import { AssistantReveal, SearchReveal } from './primitives.js'
import { RefractionLens } from './lens.js'
import { dropGeometry } from './geometry.js'
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import {
  clamp,
  mix,
  range,
  useMotion,
  useReducedMotion,
  useTransitionProgress,
  type MotionProps,
} from './spring.js'

// Smooth shoulders connect the tablet bezel to a narrowing neck during a pull.
function Neck({ p, x }: { p: number; x: number }) {
  const depth = range(p, 0, 0.64) * 72,
    neck = 44 * range(p, 0.81, 0.44)
  if (!neck || !p) return null
  return (
    <svg
      className="m27-neck"
      aria-hidden
      width="208"
      height="110"
      style={{ left: x + '%' }}
      viewBox="0 0 208 110"
    >
      <path
        fill="#050506"
        d={`M0 -1 H208 C${104 + neck} 0 ${104 + neck * 1.2} ${depth * 0.54} ${104 + neck * 0.78} ${depth * 0.86} Q104 ${depth * 1.37} ${104 - neck * 0.78} ${depth * 0.86} C${104 - neck * 1.2} ${depth * 0.54} ${104 - neck} 0 0 -1Z`}
      />
    </svg>
  )
}
function Wave({ level, speed, reduce }: { level: number; speed: number; reduce: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null),
    energy = useRef(level)
  energy.current = clamp(level)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    let raf = 0
    const gradient = ctx.createLinearGradient(0, 0, 320, 0)
    ;[
      '#ff945300',
      '#ffb26044',
      '#ffdfa8',
      '#fffde9',
      '#fcfeff',
      '#b0ddff',
      '#79a9ff44',
      '#73b6ff00',
    ].forEach((c, i) => gradient.addColorStop(i / 7, c))
    function draw(time: number) {
      if (!ctx) return
      const f = time * 0.003 * speed
      ctx.clearRect(0, 0, 320, 128)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 8; i++) {
        ctx.beginPath()
        ctx.lineWidth = i === 0 ? 4 : 2
        ctx.globalAlpha = i === 0 ? 0.82 : 0.18
        ctx.shadowBlur = i === 0 ? 22 : 12
        ctx.shadowColor = i % 2 ? '#309cff' : '#ff9d3e'
        ctx.strokeStyle = gradient
        for (let j = 0; j <= 320; j += 4) {
          const x = j / 320,
            env = Math.sin(x * Math.PI) ** 2
          const drift = Math.sin(x * Math.PI * 2 + f * 0.79 + Math.PI - 0.6)
          const y =
            64 +
            env *
              ((4 + energy.current * 14) * drift +
                energy.current ** 2 * 18 * Math.cos(12 * x + f * 1.32 + i * 0.36) +
                (i - 4) * 1.25)
          ctx.lineTo(j, y)
        }
        ctx.stroke()
      }
      if (!reduce && speed > 0) raf = requestAnimationFrame(draw)
    }
    draw(0)
    return () => cancelAnimationFrame(raf)
  }, [reduce, speed])
  return <canvas ref={ref} className="m27-wave" width="320" height="128" />
}
// A thin, traveling interface between warm and cool light. Evaluated at
// canvas resolution so it can be paused and does not run a CSS clock.
function Filament({ level, speed, reverse }: { level: number; speed: number; reverse: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const energy = useRef(level)
  energy.current = clamp(level)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    let raf = 0,
      last = 0,
      time = 0
    const w = 240,
      h = 112
    const image = ctx.createImageData(w, h)
    function draw(now: number) {
      if (!ctx) return
      if (last) time += (now - last) * 0.0028 * speed
      last = now
      const amount = energy.current
      for (let i = 0; i < w; i++) {
        const x = (i - w / 2) / (w / 2)
        const env = Math.exp(-x * x * 3.85)
        const rise =
          env * ((4 + amount * 9) * Math.sin(3.1 * x + time) + amount * 3 * Math.sin(10 * x - time * 2))
        const sign = reverse ? -1 : 1
        for (let j = 0; j < h; j++) {
          const y = sign * (j - h / 2) - rise
          const heat = Math.exp((-y * y) / 165) * env
          const core = Math.exp((-y * y) / 26) * env
          const halo = Math.exp((-y * y) / 930) * env
          const cool = Math.tanh(y * 0.32)
          const warm = (1 - cool) * 0.5
          const shine = Math.exp((-y * y) / 4.5) * (1 - x * x)
          const k = (j * w + i) * 4
          image.data[k] = halo * 29 + heat * (18 + warm * 156) + core * 80 + shine * 38
          image.data[k + 1] = halo * 39 + heat * 108 + core * 90 + shine * 41
          image.data[k + 2] = halo * 51 + heat * (173 - warm * 151) + core * 85 + shine * 47
          image.data[k + 3] = 255
        }
      }
      ctx.putImageData(image, 0, 0)
      if (speed > 0) raf = requestAnimationFrame(draw)
    }
    draw(0)
    return () => cancelAnimationFrame(raf)
  }, [speed, reverse])
  return <canvas ref={ref} width="240" height="112" className="m27-filament" />
}

export type SiriPhase = 'listening' | 'thinking' | 'answer'
export type SiriProps = MotionProps & {
  layout?: 'fixed' | 'measured'
  /** A static, noninteractive copy of the scene behind the iPad lens. */
  reflection?: ReactNode
  phase?: SiriPhase
  level?: number
  originX?: number
  children?: ReactNode
  className?: string
}
function MeasuredSiriOrb({
  phase = 'listening',
  originX = 50,
  level = 0.22,
  reflection,
  children,
  className = '',
  ...props
}: SiriProps) {
  const pad = props.device === 'ipad',
    system = useReducedMotion(),
    reduce = props.reducedMotion ?? system
  const p = useTransitionProgress('siri', props),
    q = clamp(p),
    x = mix(clamp(originX, 5, 95), 50, range(p, 0.43, 1))
  const think = useMotion(+(phase === 'thinking'), { response: 330, damping: 0.88, ...props })
  const answer = useMotion(+(phase === 'answer'), { response: 380, damping: 0.93, ...props })
  if (p <= 0) return null
  const a = clamp(answer) * q,
    t = clamp(think) * q
  const w = pad ? 90.5 : mix(124, 158, p)
  const h = pad ? 90.5 : mix(36, 116, p)
  const top = pad ? 27.5 : mix(11, 4, p)
  const style: CSSProperties = {
    top: mix(mix(top, pad ? 26 : 10, t), pad ? 36 : 9, a),
    left: (pad ? x : 50) + '%',
    width: `min(calc(100% - 24px), ${mix(mix(w, pad ? 70 : 244, t), pad ? 440 : 560, a)}px)`,
    height: mix(mix(h, pad ? 70 : 60, t), pad ? 190 : 192, a),
    borderRadius: mix(90, 44, a),
    opacity: pad ? clamp(p * 5) : clamp(p * 6),
    animationDuration:
      reduce || props.speed === 0 || phase !== 'listening' ? '0s' : 2 / (props.speed ?? 1) + 's',
  }
  const droplet = pad && a + t < 0.001
  const drop = droplet ? dropGeometry(p) : null
  const globe = (
    <>
      <RefractionLens diameter={drop?.diameter}>
        {drop && reflection && (
          <div
            ref={(el) => {
              if (el) el.inert = true
            }}
            aria-hidden
            style={{
              position: 'absolute',
              pointerEvents: 'none',
              width: '100cqw',
              height: '100cqh',
              left: 'calc(50% - ' + x + 'cqw)',
              top: drop.diameter - drop.bottom,
            }}
          >
            {reflection}
          </div>
        )}
      </RefractionLens>
      {drop && (
        <div
          style={{
            position: 'absolute',
            left: -45,
            right: -45,
            bottom: '50%',
            height: 108,
            background: 'linear-gradient(#050505,#0b0b0c 80%,transparent)',
          }}
        />
      )}
      <div className="m27-sheen" />
      {drop && <div className="m27-caustic" style={{ opacity: range(p, 0.63, 1) }} />}
      {drop && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#0f0f10',
            borderRadius: '50%',
            opacity: 0.8 * (1 - range(p, 0.5, 0.9)),
          }}
        />
      )}
      <div
        className="m27-light"
        style={{ opacity: (pad ? range(p, 0.09, 1) ** 1.24 : range(p, 0.5, 0.96)) * (1 - clamp(t + a)) }}
      >
        {drop ? (
          <Filament level={level} speed={reduce ? 0 : (props.speed ?? 1)} reverse={!props.open} />
        ) : (
          <Wave level={level} reduce={reduce} speed={a + t >= 1 ? 0 : (props.speed ?? 1)} />
        )}
      </div>
    </>
  )
  if (drop)
    return (
      <div
        style={{ containerType: 'size' }}
        className={'m27-layer m27-assistant ' + className}
        role="status"
        aria-label={phase}
      >
        <div
          className="m27-drop"
          style={{
            left: x + '%',
            opacity: clamp(p * 48),
            animationDuration:
              reduce || props.speed === 0 || p < 0.999 ? '0s' : 2.35 / (props.speed ?? 1) + 's',
          }}
        >
          <svg
            width="160"
            height="140"
            style={{ position: 'absolute', inset: 0, overflow: 'visible', filter: 'blur(10px)' }}
            aria-hidden
          >
            <path d={drop.d} transform="translate(0 3)" fill="black" opacity={0.27 * q} />
          </svg>
          <div
            className="m27-cut"
            style={{
              background:
                'linear-gradient(#060606, #101011 ' +
                Math.max(0, drop.belly - 8) +
                'px, transparent ' +
                (drop.belly + 21) +
                'px)',
              clipPath: 'path("' + drop.d + '")',
            }}
          >
            <div
              className="m27-globe"
              style={{ top: drop.bottom - drop.diameter, width: drop.diameter, height: drop.diameter }}
            >
              {globe}
            </div>
          </div>
          <svg width="160" height="140" style={{ position: 'absolute', inset: 0 }} aria-hidden>
            <path
              d={drop.d}
              fill="none"
              stroke="white"
              strokeOpacity={0.08 * clamp(p)}
              strokeWidth=".52"
            />
          </svg>
        </div>
      </div>
    )
  return (
    <div className={'m27-layer m27-assistant ' + className} role="status" aria-label={phase}>
      {pad && <Neck p={q} x={x} />}
      <div className="m27-orb" style={style}>
        {globe}
        <div
          className="m27-dots"
          style={{
            animationPlayState: reduce || props.speed === 0 ? 'paused' : 'running',
            opacity: t,
            left: pad ? '50%' : '14%',
          }}
        >
          {Array.from({ length: 8 }, (_, i) => (
            <i
              key={i}
              style={{
                transform: 'rotate(' + i * 45 + 'deg) translateY(11px) scale(' + (1 - i * 0.08) + ')',
              }}
            />
          ))}
        </div>
        <div
          className="m27-answer"
          aria-hidden={phase !== 'answer'}
          style={{
            opacity: range(a, 0.56, 1),
            visibility: a <= 0.56 ? 'hidden' : 'visible',
            transform: 'translateY(' + (1 - a) * 52 + 'px)',
            pointerEvents: phase === 'answer' && props.open ? 'auto' : 'none',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

export type SearchProps = MotionProps & {
  layout?: 'fixed' | 'measured'
  value: string
  onChange: (value: string) => void
  onDismiss: () => void
  onSubmit?: (value: string) => void
  onVoice?: () => void
  placeholder?: string
  children?: ReactNode
  keyboard?: ReactNode
  originX?: number
  className?: string
}
function MeasuredSpotlight({
  value,
  onChange,
  onDismiss,
  onSubmit,
  onVoice,
  placeholder = 'Search or Ask',
  children,
  keyboard,
  originX = 50,
  className = '',
  ...props
}: SearchProps) {
  const p = useTransitionProgress('search', props),
    pad = props.device === 'ipad',
    input = useRef<HTMLInputElement>(null)
  const x = pad ? mix(clamp(originX, 5, 95), 50, range(p, 0.38, 0.87)) : 50
  const expand = pad ? range(p, 0.855, 1) : clamp(p)
  useEffect(() => {
    if (props.open) input.current?.focus({ preventScroll: true })
    else input.current?.blur()
  }, [props.open])
  const style: CSSProperties = {
    left: x + '%',
    top: pad ? mix(-70, 58, p) : mix(11, 9, p),
    width: pad
      ? `min(calc(100% - 24px), ${mix(78, 384, expand)}px)`
      : `calc(${expand * 100}% + ${mix(124, -24, expand)}px)`,
    maxWidth: pad ? 420 : 610,
  }
  return (
    <div
      className={'m27-layer m27-assistant ' + className}
      aria-hidden={!props.open}
      style={{
        visibility: !props.open && p <= 0 ? 'hidden' : undefined,
        opacity: clamp(p * 6),
        pointerEvents: props.open ? 'auto' : 'none',
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onDismiss()
        }
      }}
    >
      <div
        style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,' + 0.08 * clamp(p) + ')' }}
        onClick={onDismiss}
      />
      {pad && <Neck p={p * 0.91} x={x} />}
      <div className="m27-search" style={style}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit?.(value)
          }}
          style={{
            height: pad ? mix(86, 68, expand) : mix(36, 96, p),
            paddingTop: pad ? 0 : mix(0, 26, p),
          }}
        >
          <input
            ref={input}
            disabled={!props.open}
            aria-label={placeholder}
            style={{ opacity: range(expand, 0.2, 0.93) }}
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.currentTarget.value)}
          />
          {value ? (
            <button
              type="button"
              aria-label="Clear"
              onClick={() => {
                onChange('')
                input.current?.focus()
              }}
            >
              ×
            </button>
          ) : (
            onVoice && (
              <button type="button" aria-label="Voice" onClick={onVoice}>
                <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="2" width="6" height="13" rx="3" />
                  <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v4" />
                </svg>
              </button>
            )
          )}
        </form>
        {children && (
          <div
            className="m27-suggestions"
            style={{
              opacity: range(expand, 0.55, 1),
              transform: 'translateY(' + -22 * (1 - expand) + 'px)',
            }}
          >
            {children}
          </div>
        )}
      </div>
      {keyboard && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            width: '100%',
            transform: 'translateY(' + 100 * (1 - p) + '%)',
          }}
        >
          {keyboard}
        </div>
      )}
    </div>
  )
}

// Default to the fixed-layout web primitives. The measured renderer is retained
// for optical studies that need the original screen-scale geometry.
export function SiriOrb({ layout = 'fixed', ...props }: SiriProps) {
  return layout === 'measured' ? <MeasuredSiriOrb {...props} /> : <AssistantReveal {...props} />
}
export function Spotlight({ layout = 'fixed', ...props }: SearchProps) {
  return layout === 'measured' ? <MeasuredSpotlight {...props} /> : <SearchReveal {...props} />
}
