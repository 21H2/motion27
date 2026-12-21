import { memo, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Heart, Globe, Play, ArrowUp, Share } from 'lucide-react'
import { AppTransition, presets, settleTime, useAppSwipe, useReducedMotion } from '../src'
import { usePlayer } from './usePlayer'
import { Icon, WidgetFace } from './art'
import { AppView, Status } from './scenes'
import { Listening } from './listening'
import valley from './media/valley.jpg'
import dusk from './media/dusk.jpg'
import dawn from './media/dawn.jpg'
import ridge from './media/ridge.jpg'
import './geniePhone.css'

type AudioProps = { volume: number; change: (level: number) => void }
const grid = [
  'FaceTime',
  'Calendar',
  'Camera',
  'Mail',
  'Notes',
  'Reminders',
  'Clock',
  'Maps',
  'Weather',
  'Books',
  'Health',
  'Wallet',
  'Settings',
  'Files',
  'Podcasts',
  'Music',
]
const dock = ['Phone', 'Safari', 'Messages', 'Photos']
const photos = [valley, dusk, ridge, dawn]
const duration = settleTime(presets.launch)

function PhotoRoll() {
  const [index, select] = useState(0)
  const [liked, like] = useState<number[]>([])
  const favorite = liked.includes(index)
  return (
    <div className="gp-photos">
      <div className="gp-photo-title">
        <strong>Today</strong>
        <span>9:41 AM</span>
      </div>
      <img className="gp-photo" src={photos[index]} draggable={false} alt="Landscape" />
      <div className="gp-film">
        {photos.map((src, i) => (
          <button
            key={src}
            aria-label={'Show photo ' + (i + 1)}
            aria-pressed={i === index}
            onClick={() => select(i)}
          >
            <img alt="" draggable={false} src={src} />
          </button>
        ))}
      </div>
      <div className="gp-photo-actions">
        <button
          aria-label="Previous photo"
          onClick={() => select((index + photos.length - 1) % photos.length)}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label="Favorite photo"
          aria-pressed={favorite}
          onClick={() => like(favorite ? liked.filter((i) => i !== index) : [...liked, index])}
        >
          <Heart fill={favorite ? '#ff375f' : 'none'} color={favorite ? '#ff375f' : 'currentColor'} />
        </button>
        <button aria-label="Next photo" onClick={() => select((index + 1) % photos.length)}>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}

const PhoneApp = memo(function PhoneApp({ name, volume, change }: { name: string } & AudioProps) {
  if (name === 'Photos') return <PhotoRoll />
  if (name === 'Music') return <Listening volume={volume} change={change} />
  if (name === 'Safari')
    return (
      <div className="gp-browser">
        <img src={dawn} alt="" draggable={false} />
        <strong>
          iOS motion
          <br />
          for the web.
        </strong>
        <span>
          <Globe size={18} />
          Motion 27
          <Share size={18} />
        </span>
      </div>
    )
  return <AppView name={name} />
})

function Tile({ name }: { name: string }) {
  return (
    <button aria-label={'Open ' + name} data-app={name}>
      <Icon name={name} />
      {!dock.includes(name) && name}
    </button>
  )
}

const HomeIcons = memo(function HomeIcons() {
  return (
    <>
      <div className="widgets">
        {['Weather', 'Calendar'].map((name) => (
          <button data-app={name} key={name} aria-label={'Open ' + name + ' widget'}>
            <WidgetFace name={name} />
            {name}
          </button>
        ))}
      </div>
      <div className="apps">
        {grid.map((name) => (
          <Tile key={name} name={name} />
        ))}
      </div>
      <div className="gp-pips" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <div className="dock glass">
        {dock.map((name) => (
          <Tile key={name} name={name} />
        ))}
      </div>
    </>
  )
})

type App = { name: string; source: { current: HTMLElement }; widget: boolean }
export function GeniePhone({ volume, change }: AudioProps) {
  const [app, select] = useState<App>()
  const [speed, setSpeed] = useState(1)
  const frame = useRef<HTMLDivElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const home = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const player = usePlayer(presets.launch, duration, speed, reduced, presets.close)
  const { active, position, go, velocity } = player
  const busy = active || player.running || position > 0
  // The pointer can start on a dock icon before the first spring frame.
  // Only arm a swipe on those launches or when the app is already opening/open.
  const swipe = useAppSwipe({
    enabled: true,
    progress: position,
    releaseSpring: presets.close,
    onProgress: player.seek,
    onRelease: go,
  })
  useLayoutEffect(() => {
    const host = frame.current!
    const fit = () =>
      host.style.setProperty('--phone-scale', String(host.getBoundingClientRect().width / 417))
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(host)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (active && previousFocus.current) screen.current?.focus({ preventScroll: true })
    if (!busy && previousFocus.current) {
      if (document.activeElement === document.body || screen.current?.contains(document.activeElement)) {
        previousFocus.current.focus({ preventScroll: true })
      }
      previousFocus.current = null
    }
  }, [active, busy])
  function launch(name: string, source: HTMLElement) {
    if (busy) return
    swipe.restart()
    previousFocus.current = document.activeElement?.classList.contains('gp-try')
      ? null
      : source.closest('button')
    select({ name, source: { current: source }, widget: source.classList.contains('widget') })
    go(true, 0)
  }
  function close() {
    if (!active) return
    swipe.restart()
    go(false)
  }
  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return
    swipe.dragged.current = false
    const tile = (e.target as Element).closest<HTMLButtonElement>('.dock [data-app]')
    if (!busy && tile) {
      launch(tile.dataset.app!, tile.firstElementChild as HTMLElement)
      e.currentTarget.setPointerCapture(e.pointerId)
    } else if (!active) return
    swipe.bind.onPointerDown(e)
  }
  function tryDemo() {
    if (active) return close()
    const tile = home.current!.querySelector<HTMLElement>('[data-app="Photos"] .app-icon')!
    launch('Photos', tile)
  }
  const phase =
    swipe.gesture?.phase === 'held'
      ? 'held'
      : player.running
        ? active
          ? 'opening'
          : 'closing'
        : active
          ? 'open'
          : 'home'
  return (
    <div
      className="gp-demo"
      role="group"
      aria-label="Genie app transition"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && active) {
          close()
          e.stopPropagation()
        }
      }}
    >
      <div className="gp-frame" ref={frame}>
        <div className="hardware phone">
          <div
            ref={screen}
            tabIndex={-1}
            aria-label={active ? app?.name : 'Home Screen'}
            role="group"
            className="screen"
            data-state={phase}
            data-dark-status={position < 0.9 || undefined}
            {...swipe.bind}
            onPointerDown={pointerDown}
            onLostPointerCapture={(e) => {
              // Touch pointers implicitly start on a child. Ignore ownership
              // transfer to the screen when a vertical drag takes over.
              if (e.target === e.currentTarget) swipe.bind.onLostPointerCapture(e)
            }}
            onClickCapture={(e) => {
              if (e.detail && swipe.dragged.current) {
                e.stopPropagation()
                swipe.dragged.current = false
                return
              }
              const tile = (e.target as Element).closest<HTMLButtonElement>('[data-app]')
              if (tile && !busy) launch(tile.dataset.app!, tile.firstElementChild as HTMLElement)
            }}
          >
            <div className="gp-scene" ref={scene}>
              <div className="home" ref={home} inert={busy}>
                <HomeIcons />
              </div>
            </div>
            {app && busy && (
              <AppTransition
                source={app.source}
                device="iphone"
                scene={scene}
                home={home}
                open={active}
                progress={position}
                velocity={velocity}
                gesture={swipe.gesture}
                radius={61}
                reducedMotion={reduced}
                icon={
                  app.widget ? (
                    <WidgetFace name={app.name} />
                  ) : (
                    <div className="iconCover">
                      <Icon name={app.name} size="100%" />
                    </div>
                  )
                }
              >
                <PhoneApp name={app.name} volume={volume} change={change} />
                <button className="gp-home" aria-label="Return to Home Screen" onClick={close}>
                  <i className="handle" />
                </button>
              </AppTransition>
            )}
            <Status pad={false} hidden={false} />
            <div className="island" aria-hidden />
          </div>
        </div>
      </div>
      <div className="gp-controls">
        <button className="gp-try" onClick={tryDemo} aria-disabled={!active && busy}>
          {active ? <ArrowUp size={15} /> : <Play size={13} fill="currentColor" />}
          {active ? 'Close app' : 'Try Genie'}
        </button>
        {!reduced && (
          <div className="gp-speed" role="group" aria-label="Animation speed">
            {[0.25, 0.5, 1].map((rate) => (
              <button key={rate} onClick={() => setSpeed(rate)} aria-pressed={rate === speed}>
                {rate}×
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
