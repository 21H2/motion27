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
  Layers,
  Hand,
  Code2,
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
import './editorial.css'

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
          <a href="https://github.com/21H2/motion27" target="_blank" rel="noreferrer">
            <Code2 size={15} /> GitHub <ArrowUpRight size={12} />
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
        <a className="m-release" href="https://github.com/21H2/motion27/releases/tag/v0.7.0">
          <span>0.7.0</span> Introducing Liquid Glass <ArrowUpRight size={13} />
        </a>
        <h1>
          Motion that <br />
          <span>feels right.</span>
        </h1>
        <p>
          Bring the feel of iOS to your React interface. Curved Genie transitions, fluid glass, and
          springs that follow your touch.
        </p>
        <div className="m-call">
          <a className="m-blue" href="#components">
            Explore components <ArrowDown size={15} />
          </a>
          <a className="m-getstarted" href="#start">
            Get started <ArrowRight size={15} />
          </a>
        </div>
        <CopyInstall />
        <div className="m-hero-note">
          <span /> Open source. Built for React.
        </div>
      </div>
      <div className="m-live">
        <div className="m-live-title">
          <span>
            <i /> Interactive demo
          </span>
          <code>AppTransition</code>
        </div>
        <GeniePhone {...props} />
        <p className="m-demo-hint">
          <Hand size={15} /> Tap an app. Swipe up, even mid-launch.
        </p>
      </div>
    </section>
  )
}
function Foundations() {
  return (
    <div className="m-foundations m-wrap">
      <div>
        <Layers size={19} />
        <span>
          <strong>27 motion presets</strong>
          <small>From a press to a full transition.</small>
        </span>
      </div>
      <div>
        <Hand size={19} />
        <span>
          <strong>Follow the gesture</strong>
          <small>Distance, direction, and momentum.</small>
        </span>
      </div>
      <div>
        <Code2 size={19} />
        <span>
          <strong>Compose in React</strong>
          <small>Your content. Your components.</small>
        </span>
      </div>
    </div>
  )
}
const recipes = {
  Genie: `import { useRef } from 'react'
import { AppTransition, useAppLauncher } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Example() {
  const icon = useRef<HTMLButtonElement>(null)
  const app = useAppLauncher()

  return (
    <div {...app.bind} style={{ position: 'relative', height: 500, touchAction: 'none' }}>
      <button ref={icon} onClick={app.launch}>Open</button>
      <AppTransition source={icon} {...app.transition}>
        <button onClick={app.close}>Close</button>
      </AppTransition>
    </div>
  )
}`,
  Glass: `import { GlassScene, GlassSwitch } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Example() {
  return (
    <GlassScene appearance="light">
      <GlassSwitch
        label="Notifications"
        defaultChecked
        onCheckedChange={console.log}
      />
    </GlassScene>
  )
}`,
}
function Quickstart() {
  const [tab, setTab] = useState<keyof typeof recipes>('Genie')
  const [copied, setCopied] = useState(false)
  const timeout = useRef(0)
  useEffect(() => () => clearTimeout(timeout.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(recipes[tab])
      setCopied(true)
      clearTimeout(timeout.current)
      timeout.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }
  return (
    <section id="start" className="m-start m-wrap">
      <div className="m-start-copy">
        <span className="m-kicker">A familiar way to build</span>
        <h2>
          Your UI.
          <br />A little more alive.
        </h2>
        <p>
          Install the package, import a component, and make it yours. Each preview includes a working
          React example.
        </p>
        <CopyInstall />
        <a className="m-textlink" href="?playground=launch&docs=1">
          Read the documentation <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="m-codebox">
        <div className="m-codehead">
          <div role="tablist" aria-label="React examples">
            {(['Genie', 'Glass'] as const).map((name) => (
              <button
                key={name}
                role="tab"
                aria-selected={name === tab}
                onClick={() => {
                  setTab(name)
                  setCopied(false)
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <button onClick={copy} aria-label="Copy React example">
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span role="status">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <pre role="tabpanel" aria-label={tab + ' React example'}>
          <code>
            {recipes[tab].split('\n').map((line, i) => (
              <span className="m-codeline" key={i}>
                <i aria-hidden>{i + 1}</i>
                <span data-import={line.startsWith('import') || undefined}>{line || ' '}</span>
              </span>
            ))}
          </code>
        </pre>
      </div>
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
    <article className="m-card" data-kind={entry.group}>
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
        <span>
          <strong>{entry.title}</strong>
          <small>
            {entry.glass
              ? glassEntries.find(([key]) => key === entry.glass)?.[3]
              : libraryEntries.find((item) => item.id === entry.preset)?.description}
          </small>
        </span>
        <ArrowUpRight size={16} />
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
    if (location.hash === '#components' || location.hash === '#start')
      requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView())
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
      <Foundations />
      <section className="m-directory" id="components">
        <div className="m-wrap">
          <div className="m-sectionhead">
            <div>
              <span className="m-kicker">The collection</span>
              <h2>Small details. Big difference.</h2>
              <p>Explore the components. Touch, drag, and make them move.</p>
            </div>
            <span className="m-total">45 interactive examples</span>
          </div>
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
      <Quickstart />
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
