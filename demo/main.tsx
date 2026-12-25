import {
  GlassPreview,
  GlassInspector,
  glassEntries,
  initialGlass,
  glassSnippet,
  type GlassId,
} from './glassPreview'
import { marked } from 'marked'
import auditText from '../docs/motion-audit.md?raw'
import { useState, useRef, useEffect, useMemo } from 'react'
import {
  Smartphone,
  Tablet,
  BookOpen,
  Code2,
  ChevronDown,
  Play,
  Pause,
  RotateCcw,
  Repeat2,
  Check,
  Copy,
  X,
  Search,
  Menu,
  SlidersHorizontal,
  MousePointer2,
  Layers,
  Maximize,
  Minimize,
  ArrowUpRight,
} from 'lucide-react'
import {
  springFor,
  presets,
  useReducedMotion,
  settleTime,
  sampleSpring,
  clamp,
  type Spring,
  type Preset,
  type Device,
  type SiriPhase,
} from '../src'
import { catalog, find, padOnly } from './catalog'
import { usePlayer } from './usePlayer'
import { Simulator } from './device'
import { ComponentPreview, componentSnippet } from './componentPreview'
import { libraryEntries, groups } from './libraryCatalog'
import '@fontsource-variable/inter'
import '../src/styles.css'
import './device.css'
import './main.css'
import { Site, Wordmark } from './site'
import {
  currentUrl,
  navigate,
  parseRoute,
  componentPath,
  glassPath,
  type Route,
} from './routes'
import { applyDocumentSeo } from './seo'
import { Docs } from './Docs'
import { SiteFooter } from './SiteFooter'
import './studioLight.css'
import './studio.css'
import './site.css'
import './docs.css'
import { StudioGuide } from './StudioGuide'

const audit = marked.parse(auditText, { async: false })

function snippet(id: Preset, device: Device, settings: Spring, cornerLag: number) {
  const launch = id === 'launch' || id === 'close'
  if (launch) {
    const custom = settings.response !== presets[id].response || settings.damping !== presets[id].damping
    return `import { useRef } from 'react'
import { useAppLauncher, AppTransition } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Example() {
  const icon = useRef<HTMLButtonElement>(null)
  const app = useAppLauncher({ initialOpen: ${id === 'close'}${custom ? `, response: ${settings.response}, damping: ${settings.damping}` : ''} })
  return (
    <div {...app.bind} style={{ position: 'relative', height: 600,
      touchAction: 'none', overflow: 'hidden', background: '#8871eb' }}>
      <button ref={icon} onClick={app.launch}
        style={{ position: 'absolute', bottom: 20, right: 20,
          width: 60, height: 60, borderRadius: 15 }}>App</button>
      <AppTransition {...app.transition} source={icon} device="${device}"
        cornerLag={${cornerLag}} icon={<div>App</div>}>
        <button onClick={() => { if (!app.dragged.current) app.close() }}
          style={{ width: '100%', height: '100%' }}>
          Tap or swipe up from the bottom to return
        </button>
      </AppTransition>
    </div>
  )
}`
  }
  const component = id === 'siri' ? 'SiriOrb' : id === 'search' ? 'Spotlight' : 'MotionSurface'
  const defaultConfig = springFor(id, device)
  const props =
    `open={open} device="${device}"` +
    (settings.response === defaultConfig.response && settings.damping === defaultConfig.damping
      ? ''
      : `
        response={${settings.response}} damping={${settings.damping}}`)
  return `import { useState } from 'react'
import { ${component} } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Example() {
  const [open, setOpen] = useState(false)${id === 'search' ? "\n  const [query, setQuery] = useState('')" : ''}
  return (
    <div style={{ position: 'relative', height: 600,
      overflow: 'hidden', background: '#8871eb' }}>
      <button onClick={() => setOpen(!open)}
        style={{ position: 'absolute', bottom: 20,
          left: 20, zIndex: 4, width: 60, height: 60 }}>
        Toggle
      </button>
      <${component}
        ${props}
        ${
          id === 'search'
            ? `value={query} onChange={setQuery}
        onDismiss={() => setOpen(false)}>
        {query || 'Suggestions'}
      </Spotlight>`
            : id === 'siri'
              ? 'phase="listening" level={0.3} />'
              : `kind="${id}"
        style={{ position: 'absolute', ${sampleStyles(id)}
          background: '#fff', color: '#111' }}>
        ${id === 'switch' ? '<span aria-hidden />' : find(id).title}
      </MotionSurface>`
        }
    </div>
  )
}`
}
function sampleStyles(id: Preset) {
  if (['push', 'switcher', 'window', 'unlock'].includes(id)) return 'inset: 0,'
  if (id === 'switch') return 'top: 100, width: 30, height: 30, borderRadius: 30,'
  if (['keyboard', 'dock', 'sheet'].includes(id)) return 'bottom: 0, width: "100%", height: 240,'
  return 'top: 10, left: "10%", width: "80%", height: 100,'
}
function Curve({ config, ms, value }: { config: Spring; ms: number; value: number }) {
  const line = useMemo(
    () =>
      Array.from({ length: 141 }, (_, i) => [
        i * 2,
        102 - 82 * sampleSpring((i * ms) / 140, config).position,
      ]),
    [config, ms],
  )
  const d = useMemo(() => 'M' + line.map((a) => a.join(',')).join(' L'), [line])
  return (
    <div className="curve">
      <svg
        viewBox="-4 -4 288 116"
        preserveAspectRatio="none"
        role="img"
        aria-label="Spring response over time"
      >
        <defs>
          <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="var(--accent)" stopOpacity=".29" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity=".01" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M ${70 * i} 0 v102`} stroke="#ffffff0d" />
        ))}
        {[20, 47, 74, 102].map((y) => (
          <path
            key={y}
            d={`M0 ${y} h280`}
            stroke={y === 20 ? '#ffffff3b' : '#ffffff10'}
            strokeDasharray={y === 20 ? '4 4' : ''}
          />
        ))}
        <path d={d + ' L280,102 H0Z'} fill="url(#fill)" />
        <path
          d={d}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.4}
          vectorEffect="non-scaling-stroke"
        />
        <circle
          cx={line[Math.round(value * 140)][0]}
          cy={line[Math.round(value * 140)][1]}
          r="3.8"
          fill="var(--accent)"
        />
      </svg>
      <div>
        <span>0 ms</span>
        <span>{ms} ms</span>
      </div>
    </div>
  )
}
function Slider({
  name,
  value,
  min,
  max,
  step = 1,
  change,
}: {
  name: string
  value: number
  min: number
  max: number
  step?: number
  change: (v: number) => void
}) {
  return (
    <label className="slider">
      <span>
        {name}
        <output>{step === 1 ? value + ' ms' : value.toFixed(2)}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={name}
        onChange={(e) => change(+e.target.value)}
        style={{ backgroundSize: (100 * (value - min)) / (max - min) + '% 100%' }}
      />
    </label>
  )
}
function App({ route }: { route: Route }) {
  const referenceMode = route.kind === 'reference'
  const startId: Preset = route.kind === 'studio' ? route.id : 'launch'
  const startDevice: Device = referenceMode ? 'iphone' : 'ipad'
  const [view, setView] = useState('preview')
  const [id, setID] = useState<Preset>(startId),
    [device, setDevice] = useState<Device>(startDevice),
    [filter, search] = useState(''),
    [dialog, show] = useState(route.kind === 'studio' && route.docs ? 'docs' : ''),
    [copied, copy] = useState(false),
    [side, sidebar] = useState(''),
    [full, focus] = useState(false)
  const [glass, setGlass] = useState<GlassId | null>(route.kind === 'glass' ? route.id : null)
  const [level, setLevel] = useState(7 / 16)
  const [glassSettings, configureGlass] = useState(initialGlass)
  const selectedGlass = glassEntries.find(([key]) => key === glass)
  const [cornerLag, setCornerLag] = useState(1)
  const [edge, setEdge] = useState<'bottom' | 'top'>('bottom')
  const [settings, configure] = useState<Spring>(() => springFor(startId, startDevice)),
    [speed, rate] = useState(1),
    [loop, repeat] = useState(false),
    [phase, setPhase] = useState<SiriPhase>('listening')
  const input = useRef<HTMLInputElement>(null),
    modal = useRef<HTMLDialogElement>(null)
  const system = useReducedMotion(),
    [reduced, reduce] = useState<boolean>(),
    rm = reduced ?? system

  const ms = useMemo(() => settleTime(settings), [settings])
  const reverse = useMemo(() => {
    const forward = springFor(id, device)
    if (settings.response !== forward.response || settings.damping !== forward.damping) return settings
    return springFor(id === 'launch' ? 'close' : id === 'close' ? 'launch' : id, device, false)
  }, [id, device, settings])
  const item = selectedGlass
    ? { title: selectedGlass[1], description: selectedGlass[3], hint: selectedGlass[4] }
    : referenceMode
      ? find(id)
      : {
          ...libraryEntries.find((e) => e.id === id)!,
          hint: libraryEntries.find((e) => e.id === id)!.action,
        }
  const code = glass
    ? glassSnippet(glass, glassSettings)
    : referenceMode
      ? snippet(id, device, settings, cornerLag)
      : componentSnippet(id, device, settings, cornerLag, edge)
  const player = usePlayer(settings, ms, speed, rm, reverse)
  const {
    position: p,
    velocity,
    time,
    active,
    running,
    paused,
    scrubbing,
    go,
    play,
    seek,
    scrub,
    reset,
  } = player
  function setActive(v: boolean, velocity?: number) {
    go(v, velocity)
    if (!v) setPhase('listening')
  }
  type NavId = Preset | `glass-${GlassId}`
  const current: NavId = glass ? `glass-${glass}` : id
  function isGlass(value: NavId): value is `glass-${GlassId}` {
    return value.startsWith('glass-')
  }
  function select(next: NavId, auto = false) {
    setView('preview')
    if (!referenceMode) {
      const path = isGlass(next) ? glassPath(next.slice(6) as GlassId) : componentPath(next)
      navigate(path, true)
      applyDocumentSeo(parseRoute(path))
    }
    if (isGlass(next)) {
      setGlass(next.slice(6) as GlassId)
      reset()
      repeat(false)
      sidebar('')
      return
    }
    setGlass(null)
    if (referenceMode && padOnly(next)) setDevice('ipad')
    if (referenceMode && next === 'island') setDevice('iphone')
    setID(next)
    reset()
    if (
      auto ||
      (!referenceMode &&
        [
          'folder',
          'sheet',
          'menu',
          'popover',
          'control',
          'island',
          'alert',
          'menuBar',
          'dock',
          'notification',
          'drawer',
          'window',
          'switcher',
          'disclosure',
        ].includes(next))
    )
      go(true)
    configure(springFor(next, device))
    setPhase('listening')
    repeat(false)
    sidebar('')
  }
  useEffect(() => {
    if (referenceMode) return
    if (route.kind === 'studio') select(route.id)
    if (route.kind === 'glass') select(`glass-${route.id}`)
    requestAnimationFrame(() =>
      document.querySelector('nav .current')?.scrollIntoView({ block: 'nearest' }),
    )
  }, [])
  function changeDevice(d: Device) {
    if (referenceMode && ((d === 'iphone' && padOnly(id)) || (d === 'ipad' && id === 'island')))
      select('launch')
    if (!referenceMode || id === 'search') configure(springFor(id, d))
    setDevice(d)
  }
  useEffect(() => {
    if (!loop || running || paused || dialog || rm) return
    const t = setTimeout(() => setActive(!active), 750 / speed)
    return () => clearTimeout(t)
  }, [loop, running, paused, active, speed, dialog, rm])
  useEffect(() => {
    if (dialog) modal.current?.showModal()
    else modal.current?.close()
    copy(false)
  }, [dialog])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (dialog) return
      if (e.key === 'Escape') {
        if (side) sidebar('')
        else if (full) focus(false)
        else setActive(!referenceMode && id === 'close')
        return
      }
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return
      if (e.key === '/' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault()
        sidebar('nav')
        requestAnimationFrame(() => input.current?.focus())
      }
      if (!glass && e.code === 'Space' && e.target === document.body) {
        e.preventDefault()
        play()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const navGroups = referenceMode
    ? catalog.map(([group, list]) => ({ group, list: list.map(([key, name, I]) => ({ key, name, I })) }))
    : groups.map((group) => ({
        group: group.title,
        list: group.ids.map((key) => {
          const entry = libraryEntries.find((e) => e.id === key)!
          return { key, name: entry.title, I: entry.Icon }
        }),
      }))
  const extended: {
    group: string
    list: { key: NavId; name: string; I: typeof Layers }[]
  }[] = navGroups
  if (!referenceMode)
    extended.splice(1, 0, {
      group: 'Liquid Glass',
      list: glassEntries.map(([key, name, I]) => ({ key: `glass-${key}` as const, name, I })),
    })
  const visible = extended.map(({ group, list }) => ({
    group,
    list: list.filter(({ name }) => name.toLowerCase().includes(filter.toLowerCase().trim())),
  }))
  return (
    <div className={referenceMode ? undefined : 'studio-page'}>
    <div className={'studio ' + (referenceMode ? '' : 'm-light ') + (full ? 'focus ' : '') + side}>
      <header>
        <div className="brand">
          <button className="navBtn" aria-label="Browse library" onClick={() => sidebar('nav')}>
            <Menu size={20} />
          </button>
          {!referenceMode ? (
            <Wordmark />
          ) : (
            <>
              <span className="mark">
                <i />
                <i />
                <i />
              </span>
              Motion <b>27</b>
            </>
          )}
        </div>
        <div className="devices">
          {(['iphone', 'ipad'] as const).map((d, i) => (
            <button key={d} className={device === d ? 'selected' : ''} onClick={() => changeDevice(d)}>
              {i ? <Tablet /> : <Smartphone />}
              {referenceMode ? (i ? 'iPad' : 'iPhone') : i ? 'Wide' : 'Compact'}
            </button>
          ))}
        </div>
        <div className="actions">
          <button onClick={() => show('docs')} aria-label="Documentation">
            <BookOpen />
            <span>Docs</span>
          </button>
          <button className="inspectBtn" aria-label="Motion settings" onClick={() => sidebar('inspect')}>
            <SlidersHorizontal />
          </button>
          <button className="primary" onClick={() => show('code')} aria-label="View code">
            <Code2 />
            <span>View code</span>
          </button>
        </div>
      </header>
      {side && <button className="backdrop" aria-label="Close sidebar" onClick={() => sidebar('')} />}
      <nav>
        {!referenceMode && (
          <div className="studio-drawer-head">
            <span>Components</span>
            <button aria-label="Close component browser" onClick={() => sidebar('')}>
              <X size={17} />
            </button>
          </div>
        )}
        <div className="filter">
          <Search />
          <input
            placeholder={referenceMode ? 'Search animations' : 'Search components'}
            ref={input}
            value={filter}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                search('')
                input.current?.blur()
              }
              if (e.key === 'Enter') {
                const first = visible.flatMap((v) => v.list)[0]
                if (first) select(first.key)
              }
            }}
          />
          {filter ? (
            <button onClick={() => search('')} aria-label="Clear search">
              <X />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </div>
        <div className="library">
          {visible.map(
            ({ group, list }) =>
              list.length > 0 && (
                <section key={group}>
                  <h4>{group}</h4>
                  {list.map(({ key, name, I }) => (
                    <button
                      key={key}
                      aria-current={current === key ? 'true' : undefined}
                      className={current === key ? 'current' : ''}
                      data-glass={isGlass(key) || undefined}
                      onClick={() => select(key)}
                    >
                      <I />
                      {name}
                      {current === key && <i />}
                    </button>
                  ))}
                </section>
              ),
          )}
          {visible.every((v) => !v.list.length) && <p>No matching animations</p>}
        </div>
        <footer>
          <Layers />
          React library <span>v0.7.0</span>
        </footer>
      </nav>
      <main data-view={referenceMode ? 'preview' : view}>
        {!referenceMode && (
          <div className="studio-topbar">
            <div className="studio-breadcrumb">
              <a href="/">Motion 27</a>
              <span>/</span>
              <a href="/#components">Components</a>
              <span>/</span>
              <strong>{item.title}</strong>
            </div>
            <div className="studio-view-tabs" role="tablist" aria-label="Component view">
              {(['preview', 'code', 'usage'] as const).map((v) => (
                <button role="tab" key={v} aria-selected={view === v} onClick={() => setView(v)}>
                  {v === 'preview' ? 'Preview' : v === 'code' ? 'Code' : 'Usage'}
                </button>
              ))}
            </div>
          </div>
        )}
        {!referenceMode && view !== 'preview' && (
          <div
            className="studio-reading"
            role="tabpanel"
            aria-label={view === 'code' ? 'Component code' : 'Component usage'}
          >
            <StudioGuide
              view={view}
              title={item.title}
              description={item.description}
              hint={item.hint}
              code={code}
              glass={!!glass}
            />
          </div>
        )}

        <button
          className="expand"
          title={full ? 'Exit focus mode' : 'Focus mode'}
          aria-label="Toggle focus mode"
          onClick={() => focus(!full)}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
        {glass ? (
          <GlassPreview
            key={glass}
            id={glass}
            hud={{ value: level, onValueChange: setLevel }}
            settings={glassSettings}
            change={configureGlass}
            compact={device === 'iphone'}
            reduced={rm}
          />
        ) : referenceMode ? (
          <Simulator
            key={id + device}
            {...{
              id,
              device,
              active,
              scrubbing,
              velocity,
              cornerLag,
              setActive,
              p,
              speed: paused ? 0 : speed,
              phase,
              reduce: rm,
              seek,
            }}
            switchDemo={(n) => select(n, true)}
          />
        ) : (
          <ComponentPreview
            key={id + device + edge}
            edge={edge}
            {...{ id, device, player, cornerLag, phase }}
            reduced={rm}
            closeSpring={id === 'close' ? settings : reverse}
          />
        )}
        {!glass && (
          <div className="transport">
            <button
              className="play"
              aria-label={running ? 'Pause' : 'Play'}
              title={running ? 'Pause' : 'Play'}
              onClick={play}
            >
              {running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </button>
            <input
              type="range"
              aria-label="Scrub animation"
              min={0}
              max={1}
              step={0.001}
              value={time}
              onChange={(e) => {
                scrub(+e.target.value)
              }}
              style={{ backgroundSize: time * 100 + '% 100%' }}
            />
            <label className="speed">
              {speed}×<ChevronDown />
              <select aria-label="Playback speed" value={speed} onChange={(e) => rate(+e.target.value)}>
                {[0.1, 0.25, 0.5, 0.75, 1, 1.5, 2].map((x) => (
                  <option key={x} value={x}>
                    {x}×
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={rm}
              className={loop ? 'on' : ''}
              title="Loop"
              aria-label="Loop"
              aria-pressed={loop}
              onClick={() => repeat(!loop)}
            >
              <Repeat2 />
            </button>
          </div>
        )}
      </main>
      <aside className="inspector">
        {!referenceMode && (
          <div className="studio-drawer-head">
            <span>Settings</span>
            <button aria-label="Close settings" onClick={() => sidebar('')}>
              <X size={17} />
            </button>
          </div>
        )}

        <div className="summary">
          {!referenceMode && <span className="studio-eyebrow">Component settings</span>}
          <h1>{item.title}</h1>
          <p>{item.description}</p>
        </div>
        {glass === 'volume' ? (
          <section>
            <div className="rowTitle">
              <h3>Level</h3>
              <output>{Math.round(level * 100)}%</output>
            </div>
            <div className="phases">
              {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                <button
                  key={v}
                  aria-pressed={level === v}
                  className={level === v ? 'selected' : ''}
                  onClick={() => setLevel(v)}
                >
                  {100 * v}%
                </button>
              ))}
            </div>
          </section>
        ) : glass ? (
          <GlassInspector settings={glassSettings} change={configureGlass} />
        ) : (
          <>
            <section>
              <div className="rowTitle">
                <h3>Spring physics</h3>
                <button
                  title="Reset spring"
                  aria-label="Reset spring"
                  onClick={() => {
                    configure(springFor(id, device))
                    setCornerLag(1)
                  }}
                >
                  <RotateCcw />
                </button>
              </div>
              <Curve config={settings} ms={ms} value={time} />
              <Slider
                name="Response"
                value={settings.response}
                min={150}
                max={950}
                change={(response) => configure({ ...settings, response })}
              />
              <Slider
                name="Damping"
                value={settings.damping}
                min={0.5}
                max={1}
                step={0.01}
                change={(damping) => configure({ ...settings, damping })}
              />
              {(id === 'expand' || id === 'close' || id === 'launch') && (
                <Slider
                  name="Edge pull"
                  value={cornerLag}
                  min={0}
                  max={1.6}
                  step={0.05}
                  change={setCornerLag}
                />
              )}
            </section>
            {!referenceMode && (id === 'launch' || id === 'close') && (
              <section className="edge-selector">
                <h3>Launch edge</h3>
                <div className="phases">
                  {(['bottom', 'top'] as const).map((value) => (
                    <button
                      key={value}
                      aria-pressed={edge === value}
                      className={edge === value ? 'selected' : ''}
                      onClick={() => {
                        setEdge(value)
                        reset()
                      }}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </section>
            )}
            {id === 'siri' && (
              <section>
                <h3>Assistant phase</h3>
                <div className="phases">
                  {(['listening', 'thinking', 'answer'] as const).map((s) => (
                    <button
                      key={s}
                      className={phase === s ? 'selected' : ''}
                      onClick={() => {
                        setActive(true)
                        setPhase(s)
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
        <section className="motion">
          <span>Reduce motion</span>
          <button
            role="switch"
            aria-label="Reduce motion"
            aria-checked={rm}
            onClick={() => {
              reduce(!rm)
              setActive(active)
              repeat(false)
            }}
          >
            <i />
          </button>
        </section>
        <div className="tip">
          <MousePointer2 />
          <p>{item.hint}</p>
        </div>
      </aside>
      <dialog
        ref={modal}
        onClose={() => show('')}
        onClick={(e) => {
          if (e.target === modal.current) show('')
        }}
      >
        <article>
          <div className="rowTitle">
            <h2>{dialog === 'code' ? item.title + ' · React' : 'Motion 27'}</h2>
            <button aria-label="Close" onClick={() => show('')}>
              <X />
            </button>
          </div>
          {dialog === 'audit' ? (
            <div className="audit" dangerouslySetInnerHTML={{ __html: audit }} />
          ) : dialog === 'code' ? (
            <>
              <p>
                {glass === 'volume' ? (
                  'Use React 18 or later. Connect onValueChange to the volume of your audio or video element.'
                ) : (
                  <>
                    Use React 18 or later. This example includes your current{' '}
                    {glass ? 'material' : 'spring'} settings.
                  </>
                )}
              </p>
              <pre>
                <code>{code}</code>
              </pre>
              <button
                className="primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(code)
                    copy(true)
                  } catch {
                    const r = document.createRange()
                    r.selectNodeContents(document.querySelector('pre')!)
                    window.getSelection()?.removeAllRanges()
                    window.getSelection()?.addRange(r)
                  }
                }}
              >
                {copied ? <Check /> : <Copy />}
                {copied ? 'Copied' : 'Copy code'}
              </button>
            </>
          ) : (
            <>
              <p>
                Motion 27 provides reusable React components for compact and wide web interfaces. Pick an
                motion preset, press play, and drag the timeline to examine the movement. Press play
                again to reverse a completed transition.
              </p>
              <h3>Try {item.title}</h3>
              <p>
                {item.hint}{' '}
                {id === 'siri' ? 'Switch between listening, thinking, and answer in the inspector.' : ''}
              </p>
              {glass ? (
                <>
                  <h3>Glass controls</h3>
                  <p>
                    Place the photo and the controls in one GlassScene. Use Regular to soften details or
                    Clear for a sharper view. The WebGL renderer loads on demand and falls back to
                    translucent CSS.
                  </p>
                </>
              ) : (
                <>
                  {' '}
                  <h3>Spring controls</h3>
                  <p>
                    Response is the natural period in milliseconds. A longer period slows the motion.
                    Damping controls overshoot. A value of 1 gives critical damping. The graph ends at
                    the estimated settling time.
                  </p>
                </>
              )}
              <h3>Research and limits</h3>
              <p>
                The Dock springs use 25 recorded phone transitions. Swipe timing and edge shape also
                respond to your gesture. Grid shapes use an older comparison clip. Search and Siri use
                public footage. The glass and demo content are simulations. See the audit for
                measurements and limits.
              </p>
              <button className="auditLink" onClick={() => show('audit')}>
                Read the motion audit <ArrowUpRight />
              </button>
              <h3>Use in React</h3>
              <p>
                Run <code>npm i @mushe/motion27</code> in your React project. Use View code to copy a
                working example.
              </p>
            </>
          )}
        </article>
      </dialog>
    </div>
      {!referenceMode && (
        <article className="studio-seo">
          <h2>{item.title} in React</h2>
          <p>{item.description}</p>
          <p>{item.hint}</p>
          <pre>
            <code>{code}</code>
          </pre>
          <p>
            Install <code>@mushe/motion27</code> and copy this example into a React project.{' '}
            <a href="/docs">Read the documentation</a>.
          </p>
        </article>
      )}
      {!referenceMode && <SiteFooter />}
    </div>
  )
}

export function DemoApp({ url }: { url?: string }) {
  const [route, setRoute] = useState(() => parseRoute(url ?? currentUrl()))
  useEffect(() => {
    applyDocumentSeo(route)
    const sync = () => setRoute(parseRoute(currentUrl()))
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [route])
  if (route.kind === 'docs') return <Docs />
  if (route.kind === 'home') return <Site />
  return <App key={canonicalKey(route)} route={route} />
}

function canonicalKey(route: Route) {
  if (route.kind === 'studio') return 'studio-' + route.id
  if (route.kind === 'glass') return 'glass-' + route.id
  return route.kind
}
