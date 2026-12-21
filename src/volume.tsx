'use client'
import { useRef, useState, type CSSProperties } from 'react'
import { clamp } from './spring.js'

export type GlassVolumeProps = {
  /** 0 (muted) to 1 (full volume). */
  value?: number
  defaultValue?: number
  onValueChange?: (level: number) => void
  label?: string
  disabled?: boolean
  name?: string
  className?: string
  style?: CSSProperties
}

const ticks = 16
const levelOf = (v: number) => (Number.isFinite(v) ? clamp(v) : 0)

/** A segmented volume HUD. Only writes to the host's onValueChange callback. */
export function GlassVolume({
  value,
  defaultValue = 7 / 16,
  onValueChange,
  label = 'Volume',
  name,
  disabled,
  className = '',
  style,
}: GlassVolumeProps) {
  const [local, setLocal] = useState(defaultValue)
  const level = levelOf(value ?? local)
  const saved = useRef(level || 0.5)
  const filled = Math.round(level * ticks)
  function change(next: number) {
    if (disabled || next === level) return
    if (next === 0 && level > 0) saved.current = level
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  const muted = level === 0
  return (
    <div className={'m27-volume ' + className} style={style} data-disabled={disabled}>
      <button
        type="button"
        disabled={disabled}
        aria-label={muted ? 'Unmute' : 'Mute'}
        onClick={() => change(muted ? saved.current : 0)}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M1 10a2 2 0 0 1 2-2h3.25l5.04-4.62C12.07 2.67 13.2 3.06 13.2 4.2v15.6c0 1.14-1.13 1.53-1.91.82L6.25 16H3a2 2 0 0 1-2-2z" />
          <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
            {muted ? (
              <path d="m16.5 9 6 6m0-6-6 6" />
            ) : (
              <>
                <path d="M16.5 8.4a6.3 6.3 0 0 1 0 7.2" />
                <path opacity={level > 0.333 ? 1 : 0} d="M20 5.4a11.8 11.8 0 0 1 0 13.2" />
              </>
            )}
          </g>
        </svg>
      </button>
      <div className="m27-volume-track">
        <div aria-hidden>
          {Array.from({ length: ticks }, (_, i) => (
            <i key={i} data-lit={i < filled} />
          ))}
        </div>
        <input
          aria-label={label}
          aria-valuetext={Math.round(level * 100) + '%'}
          disabled={disabled}
          type="range"
          min={0}
          max={1}
          step={1 / ticks}
          value={level}
          name={name}
          onChange={(e) => change(e.currentTarget.valueAsNumber)}
        />
      </div>
    </div>
  )
}
