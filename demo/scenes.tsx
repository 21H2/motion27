import { useId, useState, type ReactNode } from 'react'
import {
  Check,
  ChevronRight,
  ChevronLeft,
  PanelsTopLeft,
  RotateCw,
  Cloud,
  CloudSun,
  Sun,
  Moon,
  Wifi,
  Bluetooth,
  Plane,
  Radio,
  Flashlight,
  Camera,
  Volume2,
  Search,
  Play,
  SkipForward,
  SkipBack,
  Copy,
  Share,
  Trash2,
  Globe,
  Mic,
  Delete,
  ArrowUp,
  LockKeyhole,
  Star,
  MapPin,
} from 'lucide-react'
import { MotionSurface, clamp, type Preset, type SurfaceKind } from '../src'
import { apps, Icon } from './art'
import cellular from './media/apple/cellular.png'
import wifi from './media/apple/wifi.png'
import battery from './media/apple/battery.png'

export function Status({ pad, hidden }: { pad: boolean; hidden: boolean }) {
  const id = 'status' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <div className={'status' + (hidden ? ' hidden' : '')} aria-hidden>
      <span>9:41{pad ? '   Sat Sep 12' : ''}</span>
      <svg className="status-indicators" width="70" height="14" viewBox="0 0 70 14" fill="currentColor">
        <defs>
          {/* Convert the guide's gray ink to coverage, preserving the battery's white interior gap. */}
          <filter id={id} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -2 0 0 2 0" />
          </filter>
        </defs>
        <g filter={'url(#' + id + ')'}>
          <svg y="1.5" width="19" height="11.4" viewBox="44 10 60 36" overflow="hidden">
            <image href={cellular} width="148" height="60" />
          </svg>
          <svg x="24" y=".7" width="17" height="12.4" viewBox="33 0 81 59" overflow="hidden">
            <image href={wifi} width="148" height="60" />
          </svg>
          <svg x="45" y="1.4" width="25" height="11.2" viewBox="30 9 94 42" overflow="hidden">
            <image href={battery} width="148" height="60" />
          </svg>
        </g>
      </svg>
    </div>
  )
}
export function WeatherCard() {
  return (
    <div className="weatherCard">
      <div>
        Cupertino
        <br />
        <strong>72°</strong>
      </div>
      <div>
        <CloudSun size={32} />
        <br />
        Partly Cloudy
      </div>
    </div>
  )
}
const rows: Record<string, string[]> = {
  General: [
    'About',
    'Software Update',
    'AirDrop',
    'AirPlay & Continuity',
    'Picture in Picture',
    'iPhone Storage',
    'Background App Refresh',
    'Date & Time',
    'Keyboard',
    'Language & Region',
  ],
  Mail: ['Travel itinerary', 'Design notes', 'Weekend plans', 'June newsletter', 'Dinner on Friday'],
  Notes: ['Ideas', 'Summer reading', 'Shopping list', 'Packing list', 'Recipes'],
  Messages: ['Avery', 'Sam', 'Alex', 'Jordan', 'Jamie'],
  Calendar: ['Morning run', 'Design review', 'Lunch', 'Team sync', 'Dinner'],
  Settings: [
    'Airplane Mode',
    'Wi-Fi',
    'Bluetooth',
    'Cellular',
    'Battery',
    'General',
    'Accessibility',
    'Display & Brightness',
    'Home Screen',
    'Search',
    'Siri',
  ],
  Reminders: ['Water the plants', 'Book train tickets', 'Send postcards', 'Pick up groceries'],
  Phone: ['Favorites', 'Recents', 'Contacts', 'Keypad'],
  Music: ['Recently Added', 'Artists', 'Albums', 'Songs', 'Playlists'],
  Clock: ['Cupertino', 'New York', 'London', 'Paris', 'Tokyo'],
  Books: ['Reading Now', 'Want to Read', 'Finished', 'My Collections'],
  Files: ['Recents', 'Shared', 'Downloads', 'Documents'],
  Health: ['Activity', 'Steps', 'Sleep', 'Heart'],
  Maps: ['Home', 'Work', 'Coffee', 'Restaurants', 'Gas Stations'],
}
export function AppView({ name = 'Weather', children }: { name?: string; children?: ReactNode }) {
  if (name === 'Safari')
    return (
      <div className="appPage browserPage">
        <div className="browserBar">
          <span>
            <ChevronLeft size={19} />
          </span>
          <span>
            <PanelsTopLeft size={16} />
            apple.com
            <RotateCw size={16} />
          </span>
          <span>
            <Copy size={17} />
          </span>
        </div>
      </div>
    )
  if (name === 'Weather')
    return (
      <div className="appPage forecast">
        <div>Cupertino</div>
        <strong>72°</strong>
        <p>
          Partly Cloudy
          <br />
          H:76° L:58°
        </p>
        <section>
          Sunny conditions expected this afternoon.
          <hr />
          <div className="hours">
            {['Now', '10AM', '11AM', '12PM', '1PM', '2PM'].map((t, i) => (
              <div key={t}>
                {t}
                <br />
                {i < 3 ? <CloudSun size={25} /> : <Sun fill="#ffda4b" color="#ffda4b" size={25} />}
                <br />
                {72 + i}°
              </div>
            ))}
          </div>
        </section>
        <section>
          <small>10-DAY FORECAST</small>
          {['Today', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'].map((day, i) => (
            <div className="day" key={i}>
              <span>{day}</span>
              {i % 3 ? (
                <Sun size={23} color="#ffdc53" fill="#ffdc53" />
              ) : (
                <Cloud fill="white" size={23} />
              )}
              <span>{58 + i}°</span>
              <i style={{ marginLeft: i * 3 }} />
              {76 + i}°
            </div>
          ))}
        </section>
      </div>
    )
  return (
    <div className="appPage">
      <h2>{name}</h2>
      <div className="fakeSearch">
        <Search size={19} />
        Search
      </div>
      {name === 'Photos' ? (
        <div className="gallery">
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} style={{ filter: 'hue-rotate(' + i * 27 + 'deg)' }} />
          ))}
        </div>
      ) : (
        <section>
          {(rows[name] ?? ['Favorites', 'Recently Added', 'Shared', 'Library', 'Archive']).map(
            (s, i) => (
              <div className="row" key={s}>
                <Icon name={rows[name] ? apps[(i + 4) % apps.length] : name} size={33} />
                {s}
                <ChevronRight size={20} />
              </div>
            ),
          )}
        </section>
      )}
      {children}
    </div>
  )
}
export function KeyboardView({
  type,
  caps,
  numeric,
}: {
  type?: (s: string) => void
  caps?: boolean
  numeric?: boolean
}) {
  return (
    <div className="keyboard" onPointerDown={(e) => e.preventDefault()}>
      {(numeric
        ? ['1234567890', '-/:;()$&@', '.,?!⌫', 'ABC|space|return']
        : ['qwertyuiop', 'asdfghjkl', '↑zxcvbnm⌫', '123|space|return']
      ).map((s) => (
        <div key={s}>
          {(s.includes('|') ? s.split('|') : s.split('')).map((k) => (
            <button
              tabIndex={-1}
              key={k}
              onClick={() => type?.(k)}
              style={{ flex: k === 'space' ? 5 : k.length > 1 ? 2 : 1 }}
            >
              {k === '↑' ? (
                <ArrowUp />
              ) : k === '⌫' ? (
                <Delete />
              ) : caps && k.length === 1 ? (
                k.toUpperCase()
              ) : (
                k
              )}
            </button>
          ))}
        </div>
      ))}
      <aside>
        <Globe />
        <Mic />
      </aside>
    </div>
  )
}
export function DockView({
  onApp,
  pad,
  start,
}: {
  pad: boolean
  start?: (el: HTMLElement) => void
  onApp?: (name: string, el: HTMLElement) => void
}) {
  return (
    <div className="dock glass">
      {(pad ? apps.slice(10, 21) : apps.slice(16, 20)).map((name) => (
        <button
          key={name}
          ref={(el) => {
            if (name === 'Music' && el) start?.(el.firstElementChild as HTMLElement)
          }}
          aria-label={name}
          onClick={(e) => onApp?.(name, e.currentTarget.firstElementChild as HTMLElement)}
        >
          <Icon name={name} size={pad ? 58 : 64} />
        </button>
      ))}
    </div>
  )
}
function MenuList() {
  return (
    <div className="menuList glass">
      <div>
        Share <Share />
      </div>
      <div>
        Copy <Copy />
      </div>
      <div>
        Favorite <Star />
      </div>
      <div style={{ color: '#ff665e' }}>
        Remove <Trash2 />
      </div>
    </div>
  )
}
function Player() {
  return (
    <div className="player">
      <Icon name="Music" size={54} />
      <b>
        Night Drive
        <br />
        <small>Midnight Waves</small>
      </b>
      <i />
      <section>
        <SkipBack fill="white" />
        <Play fill="white" />
        <SkipForward fill="white" />
      </section>
    </div>
  )
}
export function Scene({ id, p, pad, active }: { id: Preset; p: number; pad: boolean; active: boolean }) {
  const q = clamp(p)
  const surface = (child: ReactNode, cls = id as string, kind = id as SurfaceKind, progress = p) => (
    <MotionSurface
      kind={kind}
      open={active}
      progress={progress}
      device={pad ? 'ipad' : 'iphone'}
      className={'scene ' + cls}
    >
      {child}
    </MotionSurface>
  )
  const bg = (opacity = 0.32, blur = 0) => (
    <div
      className="shade"
      style={{
        background: 'rgba(0,0,12,' + q * opacity + ')',
        backdropFilter: blur ? 'blur(' + blur * q + 'px)' : undefined,
      }}
    />
  )
  const base = <AppView name="Settings" />
  switch (id) {
    case 'unlock':
      return surface(
        <>
          <div>
            <LockKeyhole /> Monday, June 8
          </div>
          <strong>9:41</strong>
          <aside>
            <Flashlight />
            <Camera />
          </aside>
        </>,
      )
    case 'switcher':
      return (
        <>
          {bg(0.18, 24)}
          <div className="otherApps" style={{ opacity: q, transform: `translateX(${-50 * (1 - q)}%)` }}>
            {['Notes', 'Music', 'Mail'].map((n) => (
              <AppView key={n} name={n} />
            ))}
          </div>
          {surface(<AppView />)}
        </>
      )
    case 'folder':
      return (
        <>
          {bg(0.2, 25)}
          {surface(
            <>
              <h2>Productivity</h2>
              <div className="glass">
                {apps.slice(4, 13).map((a) => (
                  <div key={a}>
                    <Icon name={a} />
                    {a}
                  </div>
                ))}
              </div>
            </>,
          )}
        </>
      )
    case 'island':
      return surface(<Player />)
    case 'control':
      return (
        <>
          {bg(0.25, 30)}
          {surface(
            <>
              <div className="glass radios">
                {[Plane, Wifi, Bluetooth, Radio].map((I, i) => (
                  <I key={i} />
                ))}
              </div>
              <div className="glass">
                <Player />
              </div>
              <div className="glass volume">
                <Sun />
              </div>
              <div className="glass volume">
                <Volume2 />
              </div>
              <div className="glass radios">
                {[Camera, Flashlight, Moon, MapPin].map((I, i) => (
                  <I key={i} />
                ))}
              </div>
            </>,
          )}
        </>
      )
    case 'notification':
      return surface(
        <div className="glass">
          <Icon name="Messages" size={46} />
          <div>
            <b>Alex</b>
            <br />
            See you at the café!
          </div>
          <small>now</small>
        </div>,
      )
    case 'sheet':
      return (
        <>
          {base}
          {bg(0.52)}
          {surface(
            <>
              <i />
              <h3>Share</h3>
              <div className="share">
                {apps.slice(16, 20).map((a) => (
                  <div key={a}>
                    <Icon name={a} />
                    {a}
                  </div>
                ))}
              </div>
              <MenuList />
            </>,
          )}
        </>
      )
    case 'push':
      return (
        <>
          <div className="prev" style={{ transform: 'translateX(' + -28 * p + '%)' }}>
            {base}
          </div>
          {bg()}
          {surface(<AppView name="General" />)}
        </>
      )
    case 'popover':
      return (
        <>
          {base}
          {bg(0.12)}
          {surface(<MenuList />)}
        </>
      )
    case 'menu':
      return (
        <>
          {bg(0.2, 17)}
          {surface(
            <>
              <Icon name="Photos" size={72} />
              <MenuList />
            </>,
          )}
        </>
      )
    case 'alert':
      return (
        <>
          {base}
          {bg(0.42)}
          {surface(
            <div className="glass">
              <b>Delete Note?</b>
              <p>This note will move to Recently Deleted.</p>
              <div>
                <span>Cancel</span>
                <span>Delete</span>
              </div>
            </div>,
          )}
        </>
      )
    case 'keyboard':
      return (
        <>
          <AppView name="Notes" />
          {surface(<KeyboardView />, 'keyboardPanel')}
        </>
      )
    case 'switch':
      return (
        <AppView name="Settings">
          <section className="switchRow">
            <div className="row">
              <Icon name="Messages" size={34} />
              Notifications
              <div
                role="switch"
                aria-checked={active}
                style={{ background: `rgb(${77 - q * 31} ${77 + q * 126} ${87 + q * 13})` }}
              >
                {surface(<i />)}
              </div>
            </div>
          </section>
        </AppView>
      )
    case 'dock':
      return (
        <>
          {base}
          {surface(<DockView pad />)}
        </>
      )
    case 'window':
      return surface(
        <>
          {base}
          <b className="traffic">🔴 🟡 🟢</b>
        </>,
      )
    case 'menuBar':
      return (
        <>
          {base}
          <span className="appTitle">Settings</span>
          {surface(<>File　 Edit　 View　 Window　 Help</>)}
        </>
      )
    default:
      return null
  }
}
