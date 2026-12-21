import { useState, useRef, useEffect, useMemo } from 'react'
import {
  ArrowUpRight,
  ArrowDown,
  ArrowRight,
  Check,
  Copy,
  Search,
  X,
  Volume2,
  VolumeX,
  House,
  Bookmark,
  UserRound,
  Menu,
} from 'lucide-react'
import {
  GlassSwitch,
  GlassVolume,
  GlassScene,
  GlassTabBar,
  AppTransition,
  useAppLauncher,
  useReducedMotion,
  springFor,
  settleTime,
  type Preset,
} from '../src'
import { libraryEntries, groups } from './libraryCatalog'
import { ComponentPreview } from './componentPreview'
import { usePlayer } from './usePlayer'
import { glassEntries, GlassPreview, initialGlass, type GlassId } from './glassPreview'

import { Icon } from './art'
import { GeniePhone } from './GeniePhone'
import dusk from './media/dusk.jpg'
import './site.css'

const npmURL = 'https://www.npmjs.com/package/@mushe/motion27'
const command = 'npm i @mushe/motion27'
export function Wordmark() {
  return (
    <a href="?" className="m-logo" aria-label="Motion 27 home">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#171719" />
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            d={`M${6 + i * 6} 22 L${13 + i * 6} 10`}
            stroke="white"
            strokeWidth="3.1"
            strokeLinecap="round"
          />
        ))}
      </svg>
      Motion 27
    </a>
  )
}
function CopyInstall() {
  const [status, set] = useState(''),
    timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      set('Copied!')
    } catch {
      const el = document.createElement('textarea')
      el.value = command
      document.body.append(el)
      el.select()
      set(document.execCommand('copy') ? 'Copied!' : 'Select to copy')
      el.remove()
    }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => set(''), 1900)
  }
  return (
    <button className="m-install" aria-label="Copy install command" onClick={copy}>
      <span>{command}</span>
      {status === 'Copied!' ? <Check size={16} /> : <Copy size={16} />}
      <small role="status">{status}</small>
    </button>
  )
}
type AudioProps = { volume: number; change: (v: number) => void }
function Header({ filter, volume, change }: AudioProps & { filter: (s: string) => void }) {
  const [panel, open] = useState('')
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const outside = (e: Event) => {
      if (!top.current?.contains(e.target as Node)) open('')
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') open('')
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  return (
    <div className="m-header" ref={top}>
      <div className="m-wrap m-head">
        <Wordmark />
        <div className={'m-links ' + (panel === 'menu' ? 'm-open' : '')}>
          <a
            href="#components"
            onClick={() => {
              filter('All')
              open('')
            }}
          >
            Components
          </a>
          <a
            href="#components"
            onClick={() => {
              filter('Liquid Glass')
              open('')
            }}
          >
            Liquid Glass
          </a>
          <a href="?playground=launch&docs=1">Docs</a>
          <a href={npmURL} target="_blank" rel="noreferrer">
            npm <ArrowUpRight size={13} />
          </a>
        </div>
        <div className="m-nav-actions">
          <button
            aria-label="Volume controls"
            aria-expanded={panel === 'volume'}
            className="m-round"
            onClick={() => open(panel === 'volume' ? '' : 'volume')}
          >
            {volume ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <a className="m-lab" href="?playground=launch">
            Playground <ArrowUpRight size={15} />
          </a>
          <button
            className="m-menu"
            aria-label="Navigation"
            aria-expanded={panel === 'menu'}
            onClick={() => open(panel === 'menu' ? '' : 'menu')}
          >
            {panel === 'menu' ? <X /> : <Menu />}
          </button>
        </div>
        {panel === 'volume' && (
          <div className="m-hud">
            <GlassVolume label="Preview volume" value={volume} onValueChange={change} />
          </div>
        )}
      </div>
    </div>
  )
}
function Hero(props: AudioProps) {
  return (
    <section className="m-hero m-wrap">
      <div className="m-copy">
        <h1>
          iOS motion <br />
          for React.
        </h1>
        <p>Tap an app to try Genie. Swipe up to send it back to its icon, even as it opens.</p>
        <div className="m-call">
          <CopyInstall />
          <a className="m-blue" href="#components">
            Components <ArrowDown size={15} />
          </a>
        </div>
      </div>
      <GeniePhone {...props} />
    </section>
  )
}
const categories = ['All', 'Liquid Glass', ...groups.map((g) => g.title)]
type Example = {
  id: string
  title: string
  group: string
  href: string
  glass?: GlassId
  preset?: Preset
}
const catalog: Example[] = [
  ...glassEntries.map(([glass, title]) => ({
    id: 'g-' + glass,
    glass,
    title,
    group: 'Liquid Glass',
    href: '?glass=' + glass,
  })),
  ...groups.flatMap((g) =>
    g.ids.map((preset) => ({
      id: preset,
      preset,
      title: libraryEntries.find((e) => e.id === preset)!.title,
      group: g.title,
      href: '?playground=' + preset,
    })),
  ),
]
const pinned = [
  'launch',
  'g-tabs',
  'g-toggle',
  'g-volume',
  'expand',
  'g-levels',
  'g-picker',
  'siri',
  'g-morph',
  'g-parts',
  'g-tools',
  'close',
  'sheet',
  'folder',
  'control',
]
const order = (id: string) => (pinned.includes(id) ? pinned.indexOf(id) : 100)
catalog.sort((a, b) => order(a.id) - order(b.id))
const tabOptions = [House, Search, Bookmark, UserRound].map((Icon, i) => ({
  value: String(i),
  label: ['Home', 'Search', 'Saved', 'Profile'][i],
  icon: <Icon size={22} strokeWidth={2.2} />,
}))
function MiniGenie() {
  const ref = useRef<HTMLButtonElement>(null)
  const state = useAppLauncher()
  return (
    <div {...state.bind} className="m-launch">
      <button className="m-icon" ref={ref} onClick={state.launch} aria-label="Open picture">
        <Icon name="Photos" size={70} />
      </button>
      <AppTransition
        source={ref}
        {...state.transition}
        radius={20}
        icon={
          <span className="iconCover">
            <Icon name="Photos" size={70} />
          </span>
        }
      >
        <div className="m-launched" style={{ backgroundImage: 'url(' + dusk + ')' }}>
          <button onClick={state.close} aria-label="Close picture">
            <X size={17} />
          </button>
          <i />
        </div>
      </AppTransition>
    </div>
  )
}
const raised: Preset[] = [
  'alert',
  'sheet',
  'menu',
  'popover',
  'control',
  'folder',
  'island',
  'keyboard',
  'notification',
  'drawer',
  'disclosure',
  'siri',
  'search',
  'toast',
  'dock',
  'switcher',
  'window',
  'menuBar',
  'swipeAction',
]
function MiniMotion({ id }: { id: Preset }) {
  const config = useMemo(() => springFor(id, 'ipad'), [id])
  const reduce = useReducedMotion()
  const player = usePlayer(config, settleTime(config), 1, reduce)
  useEffect(() => {
    player.reset(raised.includes(id))
  }, [id])
  return (
    <div className="m-mini">
      <ComponentPreview
        edge="bottom"
        id={id}
        device="ipad"
        player={player}
        cornerLag={1}
        closeSpring={springFor('close', 'ipad')}
        reduced={reduce}
        phase="listening"
      />
    </div>
  )
}
function MiniGlass({ id }: { id: GlassId }) {
  const [settings, change] = useState({
    ...initialGlass,
    photo: glassEntries.findIndex(([key]) => key === id) % 3,
  })
  const reduced = useReducedMotion()
  if (id === 'toggle') return <GlassSwitch label="Example switch" defaultChecked />
  if (id === 'tabs')
    return (
      <GlassScene className="m-tab-demo" appearance="light" renderer="css">
        <GlassTabBar label="Sample tabs" items={tabOptions} style={{ width: 'min(90%, 334px)' }} />
      </GlassScene>
    )

  return (
    <div className="m-mini m-mini-glass">
      <GlassPreview
        id={id}
        compact={false}
        settings={settings}
        change={change}
        reduced={reduced}
        thumbnail
      />
    </div>
  )
}
function Tile({ entry, audio }: { entry: Example; audio: AudioProps }) {
  const node = useRef<HTMLDivElement>(null)
  const [show, mount] = useState(false)
  useEffect(() => {
    const frame = node.current!
    const resize = new ResizeObserver(([entry]) =>
      frame.style.setProperty('--factor', String(entry.contentRect.width / 560)),
    )
    resize.observe(frame)
    return () => resize.disconnect()
  }, [])
  useEffect(() => {
    if (!window.IntersectionObserver) {
      mount(true)
      return
    }
    const observer = new IntersectionObserver(
      ([item]) => {
        if (item.isIntersecting) {
          mount(true)
          observer.disconnect()
        }
      },
      { rootMargin: '150px' },
    )
    observer.observe(node.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <article className="m-card">
      <div ref={node} className="m-visual" data-demo={entry.id}>
        {show &&
          (entry.glass === 'volume' ? (
            <GlassVolume label="Volume" value={audio.volume} onValueChange={audio.change} />
          ) : entry.glass ? (
            <MiniGlass id={entry.glass} />
          ) : entry.id === 'launch' ? (
            <MiniGenie />
          ) : (
            <MiniMotion id={entry.preset!} />
          ))}
      </div>
      <a href={entry.href} className="m-card-title">
        {entry.title}
        <ArrowUpRight size={15} />
      </a>
    </article>
  )
}
export function Site() {
  const [category, filter] = useState('All')
  const [query, search] = useState('')
  const [limit, more] = useState(12)
  const [volume, change] = useState(7 / 16)
  function select(group: string) {
    filter(group)
    search('')
    more(12)
  }
  const results = catalog.filter(
    (e) =>
      (category === 'All' || e.group === category) &&
      [e.title, e.group].join(' ').toLowerCase().includes(query.toLowerCase().trim()),
  )
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (location.hash === '#components')
      requestAnimationFrame(() => document.getElementById('components')?.scrollIntoView())
  }, [])
  useEffect(() => {
    function focus(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault()
        field.current?.focus()
      }
    }
    window.addEventListener('keydown', focus)
    return () => window.removeEventListener('keydown', focus)
  }, [])
  return (
    <div className="m-site">
      <Header filter={select} volume={volume} change={change} />
      <Hero volume={volume} change={change} />
      <section className="m-directory" id="components">
        <div className="m-wrap">
          <div className="m-bar">
            <div className="m-filters" aria-label="Component categories">
              {categories.map((c) => (
                <button key={c} aria-pressed={c === category} onClick={() => select(c)}>
                  {c === 'All' ? 'All components' : c}
                  <span>{catalog.filter((item) => c === 'All' || item.group === c).length}</span>
                </button>
              ))}
            </div>
            <label className="m-find">
              <Search size={17} />
              <input
                ref={field}
                placeholder="Search components"
                aria-label="Search components"
                value={query}
                onChange={(e) => {
                  search(e.target.value)
                  more(12)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') search('')
                }}
              />
              {query ? (
                <button aria-label="Clear filter" onClick={() => search('')}>
                  <X size={15} />
                </button>
              ) : (
                <kbd>/</kbd>
              )}
            </label>
          </div>
          <div className="m-cards">
            {results.slice(0, limit).map((entry) => (
              <Tile key={entry.id} entry={entry} audio={{ volume, change }} />
            ))}
          </div>
          {!results.length && (
            <div className="m-empty">
              <p>No matching components.</p>
              <button onClick={() => select('All')}>Clear filters</button>
            </div>
          )}
          {results.length > limit && (
            <button className="m-more" onClick={() => more(limit + 12)}>
              Show more <ArrowDown size={16} />
            </button>
          )}
        </div>
      </section>
      <div className="m-bottom m-wrap">
        <Wordmark />
        <a href="?playground=launch">
          Open playground <ArrowRight size={15} />
        </a>
        <a href={npmURL}>
          @mushe/motion27 <ArrowUpRight size={14} />
        </a>
      </div>
    </div>
  )
}
