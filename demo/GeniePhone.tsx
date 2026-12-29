import {
  memo,
  useLayoutEffect,
  useRef,
  useState,
  useCallback,
  type RefObject,
  type PointerEvent,
} from 'react'
import { ChevronLeft, ChevronRight, Heart, Globe, Play, ArrowUp, Share } from 'lucide-react'
import {
  AppTransition,
  GlassDock,
  SearchReveal,
  GlassScene,
  GlassSurface,
  MotionSurface,
  presets,
  settleTime,
  useAppSwipe,
  useReducedMotion,
} from '../src'
import { HomePages } from './HomePages'
import { PhoneWidget } from './PhoneWidget'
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
const PhoneStatus = memo(Status)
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

function Tile({ name }: { name: string }) {
  const badge = name === 'Phone' ? '37' : name === 'Messages' ? '385' : ''
  return (
    <button aria-label={'Open ' + name} data-app={name}>
      {dock.includes(name) ? (
        <span className="gp-dock-tile">
          <PhoneIcon name={name} size={65} />
          {badge && (
            <span className="gp-badge" aria-hidden>
              {badge}
            </span>
          )}
        </span>
      ) : (
        <>
          <PhoneIcon name={name} size={60} />
          {name}
        </>
      )}
    </button>
  )
}

const HomeIcons = memo(function HomeIcons({
  page,
  setPage,
  wallpaperRef,
  search,
  folder,
  setFolder,
  reduced,
}: {
  page: number
  wallpaperRef: RefObject<HTMLImageElement | null>
  search: () => void
  setPage: (page: number) => void
  folder: boolean
  setFolder: (open: boolean) => void
  reduced: boolean
}) {
  return (
    <>
      <HomePages page={page} setPage={setPage} reduced={reduced} search={search}>
        <>
          <div className="widgets">
            {['Weather', 'Find My'].map((name) => (
              <button data-app={name} key={name} aria-label={'Open ' + name + ' widget'}>
                <div className="gp-widget">
                  <PhoneWidget name={name} />
                </div>
                {name}
              </button>
            ))}
          </div>
          <div className="apps">
            {grid.map((name) => (
              <Tile key={name} name={name} />
            ))}
          </div>
        </>
        <>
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
        </>
      </HomePages>
      <GlassDock className="dock" wallpaper={wallpaperRef} radius={41}>
        {dock.map((name) => (
          <Tile key={name} name={name} />
        ))}
      </GlassDock>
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
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const search = useCallback(() => {
    setQuery('')
    setSearching(true)
  }, [])
  const wallpaperRef = useRef<HTMLImageElement>(null)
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
    if (!source.closest('.gp-folder-sheet')) setFolder(false)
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
      '.gp-page[aria-hidden="false"] [data-app="Photos"] .app-icon, .dock [data-app="Safari"] .gp-dock-tile',
    )!
    launch(tile.closest<HTMLButtonElement>('[data-app]')!.dataset.app!, tile)
  }
  const results = searching
    ? [...grid, ...dock, ...folderApps, 'Weather', 'Find My']
        .filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()))
        .slice(0, 8)
    : []
  function openResult(name: string) {
    setSearching(false)
    if (!dock.includes(name)) setPage(folderApps.includes(name) ? 1 : 0)
    const tile = home.current?.querySelector<HTMLButtonElement>(`[data-app="${name}"]`)
    if (tile) launch(name, tile.firstElementChild as HTMLElement)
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
        if (e.key === 'Escape' && searching) {
          setSearching(false)
          e.stopPropagation()
          return
        }
        if (e.key === 'Escape' && folder && !active) {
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
            data-light-status={!!app && app.name !== 'Find My' && position > 0.78}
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
              renderer="css"
              material="regular"
              appearance="light"
              specular={false}
              reducedMotion={reduced}
            >
              <div className="gp-scene" ref={scene}>
                <picture>
                  <source srcSet={wallpaperAvif} type="image/avif" />
                  <img
                    ref={wallpaperRef}
                    className="wallpaper"
                    src={wallpaper}
                    alt=""
                    draggable={false}
                    decoding="async"
                  />
                </picture>
                <div
                  className="home"
                  ref={home}
                  inert={searching || phase === 'open' || phase === 'held'}
                >
                  <HomeIcons
                    wallpaperRef={wallpaperRef}
                    search={search}
                    page={page}
                    setPage={setPage}
                    folder={folder}
                    setFolder={setFolder}
                    reduced={reduced}
                  />
                </div>
              </div>
            </GlassScene>
            {searching && (
              <button
                className="gp-search-dismiss"
                aria-label="Dismiss app search"
                onClick={() => setSearching(false)}
              />
            )}
            <SearchReveal
              className="gp-spotlight"
              open={searching}
              value={query}
              onChange={setQuery}
              placeholder="Search apps"
              onDismiss={() => setSearching(false)}
              onSubmit={() => {
                if (results.length) openResult(results[0])
              }}
              reducedMotion={reduced}
            >
              {searching &&
                (results.length ? (
                  results.map((name) => (
                    <button type="button" key={name} onClick={() => openResult(name)}>
                      <PhoneIcon name={name} size={53} />
                      {name}
                    </button>
                  ))
                ) : (
                  <span>No results</span>
                ))}
            </SearchReveal>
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
                    !entry.widget && (
                      <div className="iconCover">
                        <PhoneIcon name={entry.name} size="100%" />
                      </div>
                    )
                  }
                >
                  {entry.widget ? (
                    (morph) => (
                      <>
                        <PhoneWidget name={entry.name} frame={morph} />
                        <button
                          className="gp-home"
                          aria-label="Return to Home Screen"
                          onClick={close}
                          style={{ opacity: morph.progress }}
                        >
                          <i className="handle" />
                        </button>
                      </>
                    )
                  ) : (
                    <>
                      <PhoneApp name={entry.name} volume={volume} change={change} />
                      <button className="gp-home" aria-label="Return to Home Screen" onClick={close}>
                        <i className="handle" />
                      </button>
                    </>
                  )}
                </AppTransition>
              )
            })}
            <PhoneStatus pad={false} hidden={false} />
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
