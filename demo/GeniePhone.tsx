import { memo, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Globe,
  Play,
  ArrowUp,
  Search,
  Share,
  Cloud,
  Sun,
  User,
} from 'lucide-react'
import {
  AppTransition,
  GlassPageControl,
  GlassScene,
  GlassSurface,
  MotionSurface,
  presets,
  settleTime,
  useAppSwipe,
  useReducedMotion,
} from '../src'
import { useAppStack } from './useAppStack'
import { usePlayer } from './usePlayer'
import { PhoneIcon } from './ios27Icons'
import { AppView, Status } from './scenes'
import { Listening } from './listening'
import valley from './media/valley.jpg'
import dusk from './media/dusk.jpg'
import dawn from './media/dawn.jpg'
import ridge from './media/ridge.jpg'
import bezel from './media/device/iphone-17-black.png'
import wallpaper from './media/device/ios27-wallpaper.webp'
import wallpaperAvif from './media/device/ios27-wallpaper.avif'
import '../src/glass.css'
import './geniePhone.css'

type AudioProps = { volume: number; change: (level: number) => void }
const grid = [
  'FaceTime',
  'Calendar',
  'Photos',
  'Camera',
  'Mail',
  'Notes',
  'Reminders',
  'Clock',
  'News',
  'TV',
  'Games',
  'Shortcuts',
  'Maps',
  'Health',
  'Wallet',
  'Files',
]
const dock = ['Phone', 'Safari', 'Messages', 'Music']
const folderApps = ['Calculator', 'Voice Memos', 'Books', 'Podcasts']
const photos = [valley, dusk, ridge, dawn]
const duration = settleTime(presets.launch)
const DEVICE = { width: 450, height: 920, screen: { x: 24, y: 23, w: 402, h: 874 } }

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

function PhoneWidget({ name }: { name: string }) {
  if (name === 'Find My')
    return (
      <span className="gp-findmy widget">
        <span className="gp-findmy-map" />
        <span className="gp-findmy-pin">
          <User size={22} fill="#8e8e93" color="#8e8e93" />
        </span>
        <b>Now</b>
        <strong>Channel St</strong>
        <small>San Francisco, CA</small>
      </span>
    )
  return (
    <span className="weather widget">
      <b>San Francisco</b>
      <strong>54°</strong>
      <span className="wicon">
        <Sun fill="#ffe340" stroke="#ffe340" size={18} />
        <Cloud size={20} fill="white" stroke="white" />
      </span>
      Partly Cloudy
      <br />
      H:57° L:49°
    </span>
  )
}

function Tile({ name }: { name: string }) {
  return (
    <button aria-label={'Open ' + name} data-app={name}>
      <PhoneIcon name={name} size={60} />
      {!dock.includes(name) && name}
    </button>
  )
}

const HomeIcons = memo(function HomeIcons({
  page,
  setPage,
  folder,
  setFolder,
  reduced,
}: {
  page: number
  setPage: (page: number) => void
  folder: boolean
  setFolder: (open: boolean) => void
  reduced: boolean
}) {
  return (
    <>
      <div className="gp-pages" data-page={page}>
        <div className="gp-page" hidden={page !== 0} inert={page !== 0}>
          <div className="widgets">
            {['Weather', 'Find My'].map((name) => (
              <button data-app={name} key={name} aria-label={'Open ' + name + ' widget'}>
                <GlassSurface className="gp-widget" radius={28} appearance="light" material="regular">
                  <PhoneWidget name={name} />
                </GlassSurface>
                {name}
              </button>
            ))}
          </div>
          <div className="apps">
            {grid.map((name) => (
              <Tile key={name} name={name} />
            ))}
          </div>
        </div>
        <div className="gp-page" hidden={page !== 1} inert={page !== 1}>
          <div className="apps gp-page-apps">
            <button
              className="gp-folder"
              aria-label="Open Utilities folder"
              aria-expanded={folder}
              onClick={() => setFolder(true)}
            >
              <GlassSurface className="gp-folder-face" radius={16} appearance="light">
                {folderApps.map((name) => (
                  <PhoneIcon key={name} name={name} size={24} />
                ))}
              </GlassSurface>
              Utilities
            </button>
            {folderApps.map((name) => (
              <Tile key={name} name={name} />
            ))}
          </div>
        </div>
      </div>
      <GlassSurface className="gp-search" radius="capsule" appearance="light">
        <Search size={13} strokeWidth={2.6} />
        Search
      </GlassSurface>
      <div className="gp-pager">
        <GlassPageControl count={2} value={page} onValueChange={setPage} label="Home Screen page" />
      </div>
      <GlassSurface className="dock" radius={38} appearance="light" floating>
        {dock.map((name) => (
          <Tile key={name} name={name} />
        ))}
      </GlassSurface>
      <MotionSurface
        kind="folder"
        className="gp-folder-sheet"
        open={folder}
        device="iphone"
        reducedMotion={reduced}
        aria-hidden={!folder}
      >
        <GlassSurface className="gp-folder-panel" radius={36} appearance="light">
          <strong>Utilities</strong>
          <div className="gp-folder-grid">
            {folderApps.map((name) => (
              <Tile key={name} name={name} />
            ))}
          </div>
        </GlassSurface>
      </MotionSurface>
      {folder && (
        <button
          className="gp-folder-dismiss"
          aria-label="Close folder"
          onClick={() => setFolder(false)}
        />
      )}
    </>
  )
})

type App = { key: number; name: string; source: { current: HTMLElement }; widget: boolean }
export function GeniePhone({ volume, change }: AudioProps) {
  const [app, select] = useState<App>()
  const serial = useRef(0)
  const [speed, setSpeed] = useState(1)
  const [page, setPage] = useState(0)
  const [folder, setFolder] = useState(false)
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
    startRegion: 1,
    progress: position,
    releaseSpring: presets.close,
    onProgress: player.seek,
    onRelease: go,
  })
  const stack = useAppStack(
    { item: app, position, velocity, gesture: swipe.gesture, open: active },
    presets.close,
    speed,
    reduced,
  )
  useLayoutEffect(() => {
    const host = frame.current!
    const fit = () =>
      host.style.setProperty('--phone-scale', String(host.getBoundingClientRect().width / DEVICE.width))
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
    if (active && (app?.source.current === source || !player.running)) return
    const returning = stack.activate((entry) => entry?.source.current === source)
    const from = Math.max(0, returning?.position ?? 0)
    // Reverse the same flight in place. A different source must never
    // inherit the previous app's displacement or start halfway expanded.
    if (returning?.gesture) swipe.restart(from, returning.gesture)
    else swipe.restart()
    previousFocus.current = document.activeElement?.classList.contains('gp-try')
      ? null
      : source.closest('button')
    select(
      returning?.item ?? {
        key: ++serial.current,
        name,
        source: { current: source },
        widget: source.classList.contains('gp-widget'),
      },
    )
    setFolder(false)
    player.seek(from)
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
    const target = e.target as Element
    if (target.closest('input, textarea, select, [role="slider"]')) return
    const tile = target.closest<HTMLButtonElement>('[data-app]')
    if (!active && tile && (player.running || tile.closest('.dock'))) {
      launch(tile.dataset.app!, tile.firstElementChild as HTMLElement)
      e.currentTarget.setPointerCapture(e.pointerId)
    } else if (!active) return
    swipe.bind.onPointerDown(e)
  }
  function tryDemo() {
    if (active) return close()
    const tile = home.current!.querySelector<HTMLElement>(
      '.gp-page:not([hidden]) [data-app="Photos"] .app-icon, .dock [data-app="Safari"] .app-icon',
    )!
    launch(tile.closest<HTMLButtonElement>('[data-app]')!.dataset.app!, tile)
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
        if (e.key === 'Escape' && folder) {
          setFolder(false)
          e.stopPropagation()
          return
        }
        if (e.key === 'Escape' && active) {
          close()
          e.stopPropagation()
        }
      }}
    >
      <div className="gp-frame" ref={frame}>
        <div className="iphone17">
          <div
            ref={screen}
            tabIndex={-1}
            aria-label={active ? app?.name : 'Home Screen'}
            role="group"
            className="screen"
            data-state={phase}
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
              if (tile) launch(tile.dataset.app!, tile.firstElementChild as HTMLElement)
            }}
          >
            <GlassScene
              className="gp-glass"
              material="regular"
              appearance="light"
              specular={false}
              reducedMotion={reduced}
            >
              <div className="gp-scene" ref={scene}>
                <picture>
                  <source srcSet={wallpaperAvif} type="image/avif" />
                  <img className="wallpaper" src={wallpaper} alt="" draggable={false} decoding="async" />
                </picture>
                <div className="home" ref={home} inert={phase === 'open' || phase === 'held'}>
                  <HomeIcons
                    page={page}
                    setPage={setPage}
                    folder={folder}
                    setFolder={setFolder}
                    reduced={reduced}
                  />
                </div>
              </div>
            </GlassScene>
            {stack.flights.map((flight) => {
              const entry = flight.item
              const front = entry === app
              if (!entry || (front && !busy)) return null
              return (
                <AppTransition
                  key={entry.key}
                  source={entry.source}
                  device="iphone"
                  scene={scene}
                  home={front ? home : undefined}
                  open={flight.open}
                  progress={flight.position}
                  velocity={flight.velocity}
                  gesture={flight.gesture}
                  radius={62}
                  reducedMotion={reduced}
                  icon={
                    entry.widget ? (
                      <div className="gp-widget">
                        <PhoneWidget name={entry.name} />
                      </div>
                    ) : (
                      <div className="iconCover">
                        <PhoneIcon name={entry.name} size="100%" />
                      </div>
                    )
                  }
                >
                  <PhoneApp name={entry.name} volume={volume} change={change} />
                  <button className="gp-home" aria-label="Return to Home Screen" onClick={close}>
                    <i className="handle" />
                  </button>
                </AppTransition>
              )
            })}
            <Status pad={false} hidden={false} />
          </div>
          <img
            className="iphone17-bezel"
            src={bezel}
            alt=""
            draggable={false}
            decoding="async"
            loading="lazy"
          />
        </div>
      </div>
      <div className="gp-controls">
        <button className="gp-try" onClick={tryDemo}>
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
