import { useId, type ReactNode, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Airplay,
  Antenna,
  BedDouble,
  Bell,
  BellOff,
  Bluetooth,
  Check,
  ChevronsUpDown,
  CircleMinus,
  CirclePlus,
  Heart,
  Link2,
  LockKeyhole,
  LockKeyholeOpen,
  Moon,
  Music2,
  Pause,
  Plane,
  Play,
  Plus,
  Power,
  QrCode,
  Radio,
  RectangleHorizontal,
  RotateCw,
  Satellite,
  Signal,
  Sun,
  Volume1,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { clamp, presets, range, settleTime, useDragTransition } from '../src'
import { usePhoneAudio } from './listening'
import { usePlayer } from './usePlayer'
import './phoneControls.css'

type Props = {
  children: ReactNode
  volume: number
  change: (v: number) => void
  reduced: boolean
  launch: (name: string) => void
}
const duration = settleTime(presets.control)
const connections = [
  ['Airplane Mode', Plane],
  ['AirDrop', Radio],
  ['Wi-Fi', Wifi],
  ['Cellular Data', Signal],
  ['Bluetooth', Bluetooth],
  ['Personal Hotspot', Link2],
  ['Satellite', Satellite],
] as const
const groups = [
  ['Favorites', Heart],
  ['Now Playing', Music2],
  ['Connectivity', Antenna],
] as const
const tools = [
  'Flashlight',
  'Timer',
  'Calculator',
  'Camera',
  'Screen Mirroring',
  'Code Scanner',
] as const

// The smaller Control Center glyphs are drawn as solid silhouettes so
// their counters remain legible when the entire phone is scaled down.
function ToolGlyph({ name }: { name: (typeof tools)[number] }) {
  const mask = useId()
  if (name === 'Screen Mirroring')
    return (
      <>
        <RectangleHorizontal size={31} />
        <RectangleHorizontal size={31} />
      </>
    )
  if (name === 'Code Scanner') return <QrCode size={34} />
  return (
    <svg viewBox="0 0 36 36" width="36" height="36" fill="currentColor" fillRule="evenodd">
      {name === 'Flashlight' && (
        <path d="M11 3Q11 1 13 1H23Q25 1 25 3V5H11ZM11 7H25Q25 10 22 12V31Q22 34 19 34H17Q14 34 14 31V12Q11 10 11 7ZM15.5 16V21A2.5 2.5 0 0 0 20.5 21V16A2.5 2.5 0 0 0 15.5 16ZM16.3 21A1.7 1.7 0 1 1 19.7 21A1.7 1.7 0 1 1 16.3 21Z" />
      )}
      {name === 'Timer' && (
        <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round">
          <path d="M18 7V2A16 16 0 1 1 6.5 7" opacity=".6" />
          <path d="M10 10L19 16Q22 20 17 20Z" fill="currentColor" />
        </g>
      )}
      {name === 'Calculator' && (
        <mask id={mask}>
          <rect x="5" y="0" width="26" height="36" rx="5" fill="white" />
          <rect x="8" y="3" width="20" height="9" rx="2" fill="black" />
          {[...Array(9)].map((_, i) => (
            <circle
              key={i}
              cx={11 + (i % 3) * 7}
              cy={17 + Math.floor(i / 3) * 6.6}
              r="2.4"
              fill="black"
            />
          ))}
        </mask>
      )}
      {name === 'Calculator' && <rect width="36" height="36" mask={'url(#' + mask + ')'} />}
      {name === 'Camera' && (
        <path d="M1 12Q1 8 5 8H9L13 4H23L27 8H31Q35 8 35 12V27Q35 31 31 31H5Q1 31 1 27ZM10 19A8 8 0 1 0 26 19A8 8 0 1 0 10 19ZM13 19A5 5 0 1 0 23 19A5 5 0 1 0 13 19ZM28 12A1.5 1.5 0 1 0 31 12A1.5 1.5 0 1 0 28 12Z" />
      )}
    </svg>
  )
}

function Level({ name, value, change }: { name: string; value: number; change: (v: number) => void }) {
  const Icon = name === 'Brightness' ? Sun : !value ? VolumeX : value < 0.4 ? Volume1 : Volume2
  return (
    <label className="cc-tile cc-level">
      <span style={{ transform: 'scaleY(' + value + ')' }} />
      <Icon size={30} strokeWidth={2.5} fill="currentColor" />
      <input
        type="range"
        aria-label={name}
        min={0}
        max={1}
        step={0.01}
        value={value}
        aria-valuetext={Math.round(value * 100) + '%'}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  )
}

function Media({
  expanded,
  output,
  selected,
  select,
}: {
  expanded: boolean
  output: () => void
  selected: boolean
  select: (v: boolean) => void
}) {
  const { track, next, playing, toggle, error } = usePhoneAudio()
  const loaded = selected || playing
  return (
    <div className="cc-tile cc-media" data-expanded={expanded}>
      <div className="cc-art">{loaded && <img src={track.art} alt="" />}</div>
      <button className="cc-output" aria-label="Audio output" onClick={output}>
        <Airplay size={18} />
      </button>
      <strong>{error ? 'Audio unavailable' : loaded ? track.title : 'Not Playing'}</strong>
      {expanded && loaded && <span>{track.artist}</span>}
      <div className="cc-transport">
        <button
          aria-label="Previous track"
          onClick={() => {
            select(true)
            next(-1)
          }}
        >
          <svg width="24" viewBox="0 0 24 20" fill="currentColor">
            <path d="M12 4Q12 2 10 3L1 9Q0 10 1 11L10 17Q12 18 12 16V11L22 17Q24 18 24 16V4Q24 2 22 3L12 9Z" />
          </svg>
        </button>
        <button
          aria-label={playing ? 'Pause audio' : 'Play audio'}
          onClick={() => {
            select(true)
            void toggle()
          }}
        >
          {playing ? <Pause fill="currentColor" size={26} /> : <Play fill="currentColor" size={26} />}
        </button>
        <button
          aria-label="Next track"
          onClick={() => {
            select(true)
            next(1)
          }}
        >
          <svg width="24" viewBox="0 0 24 20" fill="currentColor">
            <path d="M12 4Q12 2 14 3L23 9Q24 10 23 11L14 17Q12 18 12 16V11L2 17Q0 18 0 16V4Q0 2 2 3L12 9Z" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export function PhoneControls({ children, volume, change, reduced, launch }: Props) {
  const player = usePlayer(presets.control, duration, 1, reduced)
  const p = clamp(player.position)
  const visible = player.active || p > 0 || player.running
  const [selected, select] = useState(false)
  const [group, show] = useState(0)
  const [brightness, dim] = useState(0.52)
  const [enabled, set] = useState<string[]>(['Wi-Fi', 'Bluetooth', 'Cellular Data'])
  const [editing, edit] = useState(false)
  const [hidden, hide] = useState<string[]>([])
  const [detail, showDetail] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  const close = () => player.go(false)
  const dismiss = () => (detail ? showDetail('') : editing ? edit(false) : close())
  const toggle = (name: string) =>
    set((old) => (old.includes(name) ? old.filter((n) => n !== name) : [...old, name]))
  const on = (name: string) => enabled.includes(name)
  const drag = useDragTransition({
    direction: (e) => ((e.target as Element).closest('input') ? null : 'down'),
    distance: 320,
    progress: p,
    onProgress: player.seek,
    onRelease: (open, v) => player.go(open, v),
    threshold: player.active ? 0.75 : 0.25,
  })
  useLayoutEffect(() => {
    if (visible) {
      wasOpen.current = true
      panel.current?.focus({ preventScroll: true })
    } else if (wasOpen.current) {
      wasOpen.current = false
      show(0)
      edit(false)
      showDetail('')
      trigger.current?.focus({ preventScroll: true })
    }
  }, [visible])
  const open = (name: string) => {
    close()
    launch(name)
  }
  const action = (name: string) => {
    if (editing) hide((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]))
    else if (name === 'Timer') open('Clock')
    else if (name === 'Code Scanner') open('Camera')
    else if (name === 'Camera' || name === 'Calculator') open(name)
    else if (name === 'Screen Mirroring') showDetail(name)
    else toggle(name)
  }
  const network = (i: number) => {
    const [name, Icon] = connections[i]
    return (
      <button
        key={name}
        aria-label={name}
        aria-pressed={on(name)}
        data-kind={i}
        onClick={() => toggle(name)}
      >
        {i === 1 ? (
          <svg width="25" height="25" viewBox="0 0 26 26">
            {[4, 7.5, 11].map((r) => (
              <circle
                key={r}
                cx="13"
                cy="13"
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeDasharray={r * 5.3 + ' ' + r}
                transform="rotate(118 13 13)"
              />
            ))}
            <path d="M11 25L13 17L15 25Z" fill="currentColor" />
          </svg>
        ) : (
          <Icon
            size={group === 2 ? 24 : i < 3 ? 26 : 14}
            fill={i === 0 ? 'currentColor' : 'none'}
            strokeWidth={i === 2 ? 3 : 2}
          />
        )}
        {group === 2 && name}
      </button>
    )
  }
  return (
    <>
      <div
        className="gp-content"
        inert={visible}
        data-wifi={on('Wi-Fi')}
        data-cellular={on('Cellular Data') && !on('Airplane Mode')}
      >
        {children}
      </div>
      {brightness < 0.52 && (
        <div className="gp-dimmer" style={{ opacity: (0.52 - brightness) * 1.35 }} />
      )}
      {brightness > 0.52 && (
        <div
          className="gp-dimmer"
          style={{ background: 'white', opacity: (brightness - 0.52) * 0.42 }}
        />
      )}
      <div
        className="gp-cc"
        data-visible={visible}
        {...drag.bind}
        onPointerDown={(e) => {
          e.stopPropagation()
          drag.bind.onPointerDown(e)
        }}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget) drag.bind.onLostPointerCapture(e)
        }}
        onClickCapture={(e) => {
          if (e.detail && drag.dragged.current) {
            e.stopPropagation()
            drag.dragged.current = false
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && visible) {
            e.stopPropagation()
            dismiss()
          }
        }}
      >
        <button
          ref={trigger}
          className="cc-trigger"
          aria-label="Open Control Center"
          aria-expanded={visible}
          onClick={() => player.go(true)}
        />
        {visible && (
          <div
            ref={panel}
            className="cc-panel"
            role="dialog"
            aria-label="Control Center"
            tabIndex={-1}
            style={
              {
                '--cc-p': p,
                '--cc-fade': range(p, 0.06, 0.82),
                '--cc-lift': (player.position - 1) * 92 + 'px',
              } as CSSProperties
            }
            onClick={(e) => {
              if (e.target === e.currentTarget) dismiss()
            }}
          >
            <button aria-label="Close Control Center" className="cc-backdrop" onClick={dismiss} />
            <div className="cc-head">
              <button
                aria-label={editing ? 'Done editing' : 'Edit controls'}
                onClick={() => {
                  show(0)
                  edit(!editing)
                }}
              >
                {editing ? <Check /> : <Plus />}
              </button>
              <button aria-label="Power" onClick={() => showDetail('Power')}>
                <Power />
              </button>
            </div>
            <div className="cc-status" aria-hidden>
              {on('Airplane Mode') ? (
                <Plane size={17} fill="currentColor" />
              ) : on('Wi-Fi') ? (
                <Wifi size={18} strokeWidth={3} />
              ) : (
                <WifiOff size={18} />
              )}
              <span>
                100%{' '}
                <svg width="30" height="14" viewBox="0 0 30 14" fill="currentColor">
                  <rect width="27" height="14" rx="4" />
                  <path d="M28 4Q31 7 28 10Z" />
                </svg>
              </span>
            </div>
            <div className="cc-grid" key={group} data-group={group} inert={!!detail}>
              {group !== 1 && (
                <div className="cc-tile cc-connect" data-expanded={group === 2}>
                  {group === 2 ? (
                    connections.map((_, i) => network(i))
                  ) : (
                    <>
                      {network(0)}
                      {network(1)}
                      {network(2)}
                      <div className="cc-radios">{[3, 4, 5, 6].map(network)}</div>
                    </>
                  )}
                </div>
              )}
              {group !== 2 && (
                <Media
                  selected={selected}
                  select={select}
                  expanded={group === 1}
                  output={() => showDetail('Audio output')}
                />
              )}
              {group === 0 && (
                <>
                  <button
                    className="cc-tile cc-lock"
                    aria-label="Rotation Lock"
                    aria-pressed={on('Rotation Lock')}
                    onClick={() => toggle('Rotation Lock')}
                  >
                    <RotateCw size={40} />
                    {on('Rotation Lock') ? (
                      <LockKeyhole size={17} fill="currentColor" />
                    ) : (
                      <LockKeyholeOpen size={17} fill="currentColor" />
                    )}
                  </button>
                  <button
                    className="cc-tile"
                    aria-label="Silent Mode"
                    aria-pressed={on('Silent Mode')}
                    onClick={() => toggle('Silent Mode')}
                  >
                    {on('Silent Mode') ? <BellOff size={31} /> : <Bell size={31} fill="currentColor" />}
                  </button>
                  <Level name="Brightness" value={brightness} change={dim} />
                  <Level name="Volume" value={volume} change={change} />
                  <button
                    className="cc-tile cc-focus"
                    aria-label="Focus"
                    aria-pressed={on('Focus')}
                    onClick={() => toggle('Focus')}
                  >
                    <span>
                      <Moon size={22} fill="currentColor" />
                      <BedDouble size={16} />
                      <LockKeyhole size={13} />
                    </span>
                    {on('Focus') ? 'On' : 'Focus'} <ChevronsUpDown size={14} />
                  </button>
                  {tools.map((name) => (
                    <button
                      key={name}
                      className="cc-tile cc-tool"
                      aria-label={
                        editing ? (hidden.includes(name) ? 'Restore ' : 'Remove ') + name : name
                      }
                      aria-pressed={name === 'Flashlight' ? on(name) : undefined}
                      data-hidden={hidden.includes(name)}
                      disabled={hidden.includes(name) && !editing}
                      onClick={() => action(name)}
                    >
                      <ToolGlyph name={name} />
                      {editing && (hidden.includes(name) ? <CirclePlus /> : <CircleMinus />)}
                    </button>
                  ))}
                </>
              )}
            </div>
            <div role="group" className="cc-rail" aria-label="Control groups">
              {groups.map(([name, Icon], i) => (
                <button
                  key={name}
                  aria-label={name}
                  aria-pressed={group === i}
                  onClick={() => {
                    show(i)
                    edit(false)
                  }}
                >
                  <Icon size={18} fill={i === 2 ? 'none' : 'currentColor'} />
                </button>
              ))}
            </div>
            {detail && (
              <div className="cc-detail" onClick={() => showDetail('')}>
                <div className="cc-tile" onClick={(e) => e.stopPropagation()}>
                  <strong>{detail}</strong>
                  {detail === 'Power' ? (
                    <button onClick={() => showDetail('Screen off')}>Turn off preview</button>
                  ) : detail === 'Screen off' ? null : (
                    <span>{detail === 'Audio output' ? '✓  iPhone' : 'No devices available'}</span>
                  )}
                  <button autoFocus aria-label="Dismiss" onClick={() => showDetail('')}>
                    <X />
                  </button>
                </div>
                {detail === 'Screen off' && (
                  <button
                    autoFocus
                    className="cc-sleep"
                    aria-label="Wake preview"
                    onClick={(e) => {
                      e.stopPropagation()
                      close()
                    }}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}
