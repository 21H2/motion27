import { useRef, useState, useEffect, type ReactNode, type CSSProperties } from 'react'
import {
  Album,
  Archive,
  ArrowDownToLine,
  ArrowUp,
  AudioLines,
  Bell,
  Bluetooth,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Delete,
  Ellipsis,
  Folder,
  Heart,
  Inbox,
  Lock,
  LockOpen,
  Maximize2,
  Minimize2,
  Moon,
  PanelLeft,
  Pause,
  Plane,
  Play,
  Plus,
  Search,
  Send,
  Share,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Star,
  Sun,
  Trash2,
  Volume2,
  Wifi,
  X,
  type LucideIcon,
} from 'lucide-react'
import {
  AssistantReveal,
  MotionSurface,
  MotionSwitch,
  SearchReveal,
  clamp,
  useDragTransition,
  type Device,
  type Preset,
  type SiriPhase,
  type SurfaceKind,
} from '../src'
import { Icon, Wallpaper } from './art'
import { cover, works } from './landscape'
import { usePlayer } from './usePlayer'
import './ios.css'

type Scene = {
  id: Preset
  device: Device
  player: ReturnType<typeof usePlayer>
  phase: SiriPhase
  reduced: boolean
}
function motion({ player, device, reduced }: Scene) {
  return { open: player.active, progress: player.position, device, reducedMotion: reduced }
}
function Layer({
  scene,
  kind,
  children,
  cls,
  style,
}: {
  scene: Scene
  kind?: SurfaceKind
  children?: ReactNode
  cls: string
  style?: CSSProperties
}) {
  return (
    <MotionSurface
      {...motion(scene)}
      kind={kind ?? (scene.id as SurfaceKind)}
      className={'ios-layer ' + cls}
      style={style}
    >
      {children}
    </MotionSurface>
  )
}
function Scrim({ player }: { player: Scene['player'] }) {
  return (
    <button
      className="ios-scrim"
      data-active={player.active || undefined}
      aria-label="Dismiss overlay"
      tabIndex={player.active ? 0 : -1}
      style={{ opacity: clamp(player.position), pointerEvents: player.active ? 'auto' : 'none' }}
      onClick={() => player.go(false)}
    />
  )
}
function Pull({
  player,
  top = false,
  children,
  cls = '',
  label,
  distance = 155,
}: {
  player: Scene['player']
  top?: boolean
  children?: ReactNode
  cls?: string
  label?: string
  distance?: number
}) {
  const drag = useDragTransition<HTMLButtonElement>({
    progress: player.position,
    distance,
    direction: top ? 'down' : 'up',
    onProgress: player.seek,
    onRelease: player.go,
    threshold: 0.36,
  })
  return (
    <button
      aria-label={label ?? (top ? 'Pull down to reveal' : 'Drag up to reveal')}
      className={'ios-pull ' + (top ? 'north ' : 'south ') + cls}
      {...drag.bind}
      onClick={(e) => {
        if (!e.detail || !drag.dragged.current) player.go(!player.active)
      }}
    >
      {children ?? <i />}
    </button>
  )
}
function Round({ label, icon: Glyph, action }: { label: string; icon: LucideIcon; action: () => void }) {
  return (
    <button className="ios-round" aria-label={label} onClick={action}>
      <Glyph size={20} />
    </button>
  )
}
function PhotoScene(scene: Scene) {
  const { player, id } = scene
  const [index, setIndex] = useState(0)
  const [favorites, setFavorites] = useState<number[]>([])
  const [removed, setRemoved] = useState(false)
  const [travel, setTravel] = useState<number[]>([])
  const saved = travel.includes(index)
  const favorite = favorites.includes(index)
  const heart = () =>
    setFavorites(favorite ? favorites.filter((i) => i !== index) : [...favorites, index])
  const [order, sort] = useState('Newest First')
  const close = () => player.go(false)
  const show = () => player.go(true)
  const [folder, move] = useState('Recents')
  const src = cover(index)
  const menu = id === 'menu'
  const alert = id === 'alert'
  const popover = id === 'popover'
  const toast = id === 'toast'
  const sheet = id === 'sheet'
  const trigger = alert
    ? 'Delete photo'
    : popover
      ? 'Sort photos'
      : menu
        ? 'More actions'
        : toast
          ? 'Add to album'
          : 'Share photo'
  const glyph = alert ? Trash2 : popover ? SlidersHorizontal : menu ? Ellipsis : toast ? Plus : Share
  const onAction = () => {
    if (toast) {
      if (!saved) setTravel([...travel, index])
      move('Travel')
    }
    show()
  }
  useEffect(() => {
    if (!toast || !player.active || player.running || player.paused) return
    const t = setTimeout(close, 2400)
    return () => clearTimeout(t)
  }, [toast, player.active, player.running, player.paused])
  const photos = order === 'Oldest First' ? [2, 1, 0] : [0, 1, 2]
  return (
    <>
      <div className="ios-photo">
        <img src={src} alt="" className="ios-current-photo" />
        <div className="photo-title">
          <strong>{works[index]}</strong>
          <span>
            {folder} · {['Today', 'Yesterday', 'Monday'][index]}
          </span>
        </div>
        {(menu || popover) && <Round label={trigger} icon={glyph} action={onAction} />}
        <div className="ios-toolbar">
          <button aria-label="Favorite" aria-pressed={favorite} onClick={heart}>
            <Heart size={22} fill={favorite ? 'currentColor' : 'none'} />
          </button>
          <div className="ios-film">
            {photos.map((n) => (
              <button
                key={n}
                aria-pressed={n === index}
                aria-label={works[n]}
                onClick={() => {
                  setIndex(n)
                  if (toast) close()
                  move(travel.includes(n) ? 'Travel' : 'Recents')
                }}
              >
                <img alt="" src={cover(n)} />
              </button>
            ))}
          </div>
          {!menu && !popover && (
            <button aria-label={trigger} onClick={onAction}>
              {alert ? <Trash2 /> : toast ? saved ? <CircleCheck /> : <Plus /> : <Share />}
            </button>
          )}
        </div>
        {sheet && <Pull player={player} />}
      </div>
      {removed && (
        <div className="ios-empty">
          <Trash2 size={35} />
          <strong>Moved to Recently Deleted</strong>
          <button onClick={() => setRemoved(false)}>Undo</button>
        </div>
      )}
      {!toast && <Scrim player={player} />}
      {sheet && (
        <Layer scene={scene} cls="ios-sheet sheet-surface frost">
          <Pull player={player} label="Pull down to dismiss sheet" cls="ios-grabber" />
          <div className="ios-heading">
            <img src={src} alt="" />
            <div>
              <b>{works[index]}</b>
              <small>1 Photo</small>
            </div>
            <Round icon={X} action={close} label="Close share sheet" />
          </div>
          <div className="ios-sheet-options">
            {(['Favorites', 'Travel', 'Wallpapers', 'Shared'] as const).map((name, i) => (
              <button
                key={name}
                onClick={() => {
                  move(name)
                  if (i === 0 && !favorite) heart()
                  close()
                }}
              >
                <span style={{ backgroundImage: 'url(' + cover((i + 1) % 3) + ')' }}>
                  {i === 0 ? <Heart fill="white" /> : <Album />}
                </span>
                {name}
              </button>
            ))}
          </div>
          <div className="ios-group">
            <a className="ios-row" href={src} onClick={close} download={works[index] + '.jpg'}>
              Save Image
              <ArrowDownToLine />
            </a>
            <button
              className="ios-row"
              onClick={() => {
                heart()
                close()
              }}
            >
              {favorite ? 'Remove from Favorites' : 'Add to Favorites'}
              <Heart />
            </button>
          </div>
        </Layer>
      )}
      {menu && (
        <Layer scene={scene} cls="ios-options frost">
          <button
            className="ios-row"
            onClick={() => {
              heart()
              close()
            }}
          >
            {favorite ? 'Unfavorite' : 'Favorite'}
            <Heart />
          </button>
          <a className="ios-row" href={src} download={works[index] + '.jpg'} onClick={close}>
            Save to Files
            <ArrowDownToLine />
          </a>
          <button
            className="ios-row"
            onClick={() => {
              move('Travel')
              close()
            }}
          >
            Add to Travel
            <Folder />
          </button>
          <button
            className="ios-row red"
            onClick={() => {
              setRemoved(true)
              close()
            }}
          >
            Delete
            <Trash2 />
          </button>
        </Layer>
      )}
      {popover && (
        <Layer scene={scene} cls="ios-options frost">
          <small>Sort by</small>
          {['Newest First', 'Oldest First'].map((k) => (
            <button
              key={k}
              className="ios-row"
              onClick={() => {
                sort(k)
                close()
              }}
            >
              {k}
              {order === k && <Check />}
            </button>
          ))}
        </Layer>
      )}
      {alert && (
        <Layer scene={scene} cls="ios-alert frost">
          <h3>Delete Photo?</h3>
          <p>This photo will move to Recently Deleted for 30 days.</p>
          <div>
            <button onClick={close}>Cancel</button>
            <button
              className="red"
              onClick={() => {
                close()
                setRemoved(true)
              }}
            >
              Delete
            </button>
          </div>
        </Layer>
      )}
      {toast && (
        <Layer scene={scene} cls="ios-toast toast-surface frost">
          <CircleCheck size={20} />
          Added to Travel
          <button
            onClick={() => {
              move('Recents')
              setTravel(travel.filter((i) => i !== index))
              close()
            }}
          >
            Undo
          </button>
        </Layer>
      )}
    </>
  )
}

const messages = [
  {
    sender: 'Maya Chen',
    initials: 'MC',
    title: 'Weekend plans',
    body: 'The cabin is booked. See you at the lake!',
    time: '9:41 AM',
    color: '#687eda',
  },
  {
    sender: 'Jon Bell',
    initials: 'JB',
    title: 'Photo selects',
    body: 'Here are the edits from yesterday’s shoot.',
    time: '8:30 AM',
    color: '#ff9052',
  },
  {
    sender: 'Eva Cruz',
    initials: 'EC',
    title: 'Dinner tonight',
    body: 'I found a table by the window for six.',
    time: 'Yesterday',
    color: '#18b59c',
  },
  {
    sender: 'Noah Park',
    initials: 'NP',
    title: 'Train tickets',
    body: 'The train leaves at 8 on Saturday.',
    time: 'Monday',
    color: '#ad77d6',
  },
]
function MailScene(scene: Scene) {
  const { id, player } = scene
  const swipe = id === 'swipeAction',
    drawer = id === 'drawer',
    tabs = id === 'tab'
  const [archived, archive] = useState(false)
  const [box, setBox] = useState(0)
  const [selected, read] = useState<number>()
  const mailboxes = ['Inbox', 'Flagged', 'Archive']
  const drag = useDragTransition<HTMLButtonElement>({
    progress: player.position,
    distance: 88,
    direction: 'left',
    onProgress: player.seek,
    onRelease: player.go,
  })
  const entry = (i: number) => {
    const m = messages[i]
    return (
      <>
        <span className="ios-avatar" style={{ background: m.color }}>
          {m.initials}
        </span>
        <div>
          <strong>{m.sender}</strong>
          <b>{m.title}</b>
          <small>{m.body}</small>
        </div>
        <time>{m.time}</time>
      </>
    )
  }
  return (
    <div className="ios-page ios-mail">
      <div className="ios-heading">
        {drawer && <Round label="Show mailboxes" icon={PanelLeft} action={() => player.go(true)} />}
        <h2>{mailboxes[box]}</h2>
        {archived && (
          <button
            onClick={() => {
              archive(false)
              player.go(false)
            }}
          >
            Undo
          </button>
        )}
      </div>
      {tabs && (
        <div className="ios-segment">
          <Layer scene={scene} cls="tab-indicator" />
          <button aria-pressed={!player.active} onClick={() => player.go(false)}>
            All Mail
          </button>
          <button aria-pressed={player.active} onClick={() => player.go(true)}>
            Flagged
          </button>
        </div>
      )}
      <div className="ios-group ios-inbox">
        {messages.map((m, i) => {
          if (
            (i === 0 && archived) ||
            (tabs && player.active && i % 2 === 0) ||
            (drawer && box === 1 && i % 2 === 0) ||
            (drawer && box === 2 && i !== 2)
          )
            return null
          if (i === 0 && swipe)
            return (
              <div key={i} className="ios-swipe">
                <button
                  className="ios-archive"
                  disabled={!player.active}
                  onClick={() => {
                    archive(true)
                    player.go(false)
                  }}
                >
                  <Archive size={19} />
                  Archive
                </button>
                <Layer scene={scene} cls="swipe-row">
                  <button
                    className="ios-letter"
                    {...drag.bind}
                    onClick={(e) => {
                      if (!e.detail || !drag.dragged.current) player.go(!player.active)
                    }}
                  >
                    {entry(i)}
                  </button>
                </Layer>
              </div>
            )
          return (
            <button key={i} className="ios-letter" onClick={() => read(i)}>
              {entry(i)}
            </button>
          )
        })}
      </div>
      {selected !== undefined && (
        <div className="ios-page ios-message-detail">
          <button onClick={() => read(undefined)}>
            <ChevronLeft />
            {mailboxes[box]}
          </button>
          <h2>{messages[selected].title}</h2>
          <strong>{messages[selected].sender}</strong>
          <p>{messages[selected].body}</p>
        </div>
      )}
      {drawer && (
        <>
          <Scrim player={player} />
          <Layer scene={scene} cls="ios-sidebar frost">
            <h2>Mailboxes</h2>
            {[Inbox, Star, Archive].map((Glyph, i) => (
              <button
                key={i}
                className="ios-row"
                aria-pressed={box === i}
                onClick={() => {
                  setBox(i)
                  player.go(false)
                }}
              >
                <Glyph />
                {mailboxes[i]}
              </button>
            ))}
          </Layer>
        </>
      )}
    </div>
  )
}

function SettingsScene(scene: Scene) {
  const { id, player } = scene
  const [allow, setAllow] = useState(true)
  const [wifi, setWifi] = useState(true)
  const [bluetooth, setBluetooth] = useState(true)
  const [sound, setSound] = useState(true)
  const [badge, setBadge] = useState(true)
  const [style, select] = useState(1)
  const [preview, choose] = useState(0)
  const details = ['Always', 'When Unlocked', 'Never']
  const disclosure = id === 'disclosure'
  const prefs = (
    <>
      <div className="ios-group">
        <div className="ios-row">
          Allow Notifications
          <MotionSwitch
            reducedMotion={scene.reduced}
            aria-label="Enable notifications"
            checked={id === 'switch' ? player.active : allow}
            progress={id === 'switch' ? player.position : undefined}
            onChange={id === 'switch' ? player.go : setAllow}
          />
        </div>
      </div>
      <h4>Alerts</h4>
      <div className="ios-group">
        <div className="ios-choices">
          {['Lock Screen', 'Notification Center', 'Banners'].map((name, i) => (
            <button key={name} aria-pressed={style === i} onClick={() => select(i)}>
              <span className={'ios-diagram diagram-' + i}>
                <i />
                <i />
              </span>
              {name}
              <CircleCheck size={19} />
            </button>
          ))}
        </div>
        <div className="ios-row">
          Sounds
          <MotionSwitch
            reducedMotion={scene.reduced}
            aria-label="Sounds"
            checked={sound}
            onChange={setSound}
          />
        </div>
        <div className="ios-row">
          Badges
          <MotionSwitch
            reducedMotion={scene.reduced}
            aria-label="Badges"
            checked={badge}
            onChange={setBadge}
          />
        </div>
      </div>
    </>
  )
  if (disclosure)
    return (
      <div className="ios-page ios-settings">
        <h2>Notifications</h2>
        <h4>Display As</h4>
        <div className="ios-group">
          <div className="ios-choices">
            {['Count', 'Stack', 'List'].map((s, i) => (
              <button key={s} aria-pressed={style === i} onClick={() => select(i)}>
                <span className={'ios-diagram diagram-' + i}>
                  <i />
                  <i />
                </span>
                {s}
                <CircleCheck size={19} />
              </button>
            ))}
          </div>
        </div>
        <div className="ios-group ios-disclosure">
          <button
            className="ios-row"
            onClick={() => player.go(!player.active)}
            aria-expanded={player.active}
          >
            Show Previews
            <span>
              {details[preview]}
              <ChevronDown size={16} />
            </span>
          </button>
          <Layer scene={scene} cls="ios-group">
            <div>
              {details.map((name, i) => (
                <button
                  className="ios-row"
                  key={name}
                  onClick={() => {
                    choose(i)
                    player.go(false)
                  }}
                >
                  {name}
                  {preview === i && <Check />}
                </button>
              ))}
            </div>
          </Layer>
        </div>
      </div>
    )
  if (id === 'switch')
    return (
      <div className="ios-page ios-settings">
        <div className="ios-heading">
          <Icon name="Messages" size={38} />
          <h2>Messages</h2>
        </div>
        {prefs}
      </div>
    )
  return (
    <>
      <div
        className="ios-page ios-settings"
        style={{ transform: 'translateX(' + -player.position * 26 + '%)' }}
      >
        <h2>Settings</h2>
        <div className="ios-group">
          <div className="ios-row">
            <span>
              <i className="ios-tile blue">
                <Wifi size={18} />
              </i>
              Wi-Fi
            </span>
            <MotionSwitch
              reducedMotion={scene.reduced}
              aria-label="Wi-Fi"
              checked={wifi}
              onChange={setWifi}
            />
          </div>
          <div className="ios-row">
            <span>
              <i className="ios-tile blue">
                <Bluetooth size={18} />
              </i>
              Bluetooth
            </span>
            <MotionSwitch
              reducedMotion={scene.reduced}
              aria-label="Bluetooth"
              checked={bluetooth}
              onChange={setBluetooth}
            />
          </div>
        </div>
        <div className="ios-group">
          <button className="ios-row" onClick={() => player.go(true)}>
            <span>
              <i className="ios-tile coral">
                <Bell size={18} fill="white" />
              </i>
              Notifications
            </span>
            <ChevronRight />
          </button>
        </div>
      </div>
      <Layer scene={scene} cls="ios-page ios-settings">
        <button className="ios-back" onClick={() => player.go(false)}>
          <ChevronLeft size={19} />
          Settings
        </button>
        <h2>Notifications</h2>
        {prefs}
      </Layer>
    </>
  )
}

function MessagesScene(scene: Scene) {
  const { player, id } = scene
  const [text, write] = useState('')
  const [sent, send] = useState('')
  const [received, receive] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const keyboard = id === 'keyboard'
  const press = id === 'press'
  const notification = id === 'notification'
  function submit() {
    if (!text.trim()) return
    send(text)
    write('')
    player.go(false)
    input.current?.blur()
  }

  return (
    <div className="ios-page ios-chat">
      <div className="ios-contact">
        <span className="ios-avatar">MC</span>
        <b>Maya</b>
      </div>
      <div
        className="ios-thread"
        style={{ transform: keyboard ? 'translateY(' + -player.position * 199 + 'px)' : undefined }}
      >
        <small>iMessage · Today 9:41 AM</small>
        <p>What time should we meet?</p>
        <p className="sent">How about sunset?</p>
        <p>Perfect. See you at the lake!</p>
        {sent && <p className="sent">{sent}</p>}
        {received && <p>See you soon!</p>}
      </div>
      {keyboard && (
        <>
          <form
            className="ios-composer"
            style={{ transform: 'translateY(' + -player.position * 199 + 'px)' }}
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <input
              aria-label="Message draft"
              inputMode="none"
              ref={input}
              placeholder="iMessage"
              value={text}
              onChange={(e) => write(e.target.value)}
              onFocus={() => player.go(true)}
              onClick={() => !player.active && player.go(true)}
            />
            <button disabled={!text.trim()} aria-label="Send preview message">
              <ArrowUp size={19} />
            </button>
          </form>
          <Layer scene={scene} cls="input-panel">
            {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row) => (
              <div key={row}>
                {row.split('').map((letter) => (
                  <button
                    key={letter}
                    onClick={() => write((t) => t + (t ? letter.toLowerCase() : letter))}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            ))}
            <div>
              <button
                aria-label="Hide keyboard"
                onClick={() => {
                  player.go(false)
                  input.current?.blur()
                }}
              >
                <ChevronDown />
              </button>
              <button className="ios-space" onClick={() => write((t) => t + ' ')}>
                space
              </button>
              <button aria-label="Backspace" onClick={() => write((t) => t.slice(0, -1))}>
                <Delete size={20} />
              </button>
            </div>
          </Layer>
          <Pull player={player} distance={190} />
        </>
      )}
      {press && (
        <Layer scene={scene} cls="ios-press">
          <button
            className="press-target"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              player.go(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') player.go(true)
            }}
            onKeyUp={() => player.go(false)}
            onPointerUp={() => player.go(false)}
            onPointerCancel={() => player.go(false)}
            onBlur={() => player.go(false)}
            onClick={() => send('On my way!')}
          >
            <Send size={18} />
            On my way!
          </button>
        </Layer>
      )}
      {notification && (
        <>
          <button
            className="ios-primary"
            onClick={() => {
              receive(false)
              player.go(true)
            }}
          >
            Preview Notification
          </button>
          <Layer scene={scene} cls="notification-surface frost">
            <button
              onClick={() => {
                receive(true)
                player.go(false)
              }}
            >
              <Icon name="Messages" size={43} />
              <span>
                <strong>Maya Chen</strong>
                <small>See you soon!</small>
              </span>
            </button>
            <button aria-label="Dismiss notification" onClick={() => player.go(false)}>
              <X size={18} />
            </button>
          </Layer>
        </>
      )}
    </div>
  )
}

function LibraryScene(scene: Scene) {
  const { id, player, phase } = scene
  const [query, search] = useState('')
  const [selected, select] = useState('')
  const [choice, choose] = useState(0)
  const projects = ['Field notes', 'Studio archive', 'Review board']
  const docs = projects.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()))
  const close = () => player.go(false)
  const ask = id === 'siri'
  const menu = id === 'menuBar'
  const folder = id === 'folder'
  const dock = id === 'dock'
  const appNames = ['Files', 'Notes', 'Mail', 'Photos', 'Music', 'Messages']
  const open = (name: string) => {
    select(name)
    close()
  }
  return (
    <>
      {folder && (
        <button className="ios-mini-folder" onClick={() => player.go(true)}>
          <div>
            {appNames.map((n) => (
              <Icon key={n} name={n} size="100%" />
            ))}
          </div>
          Productivity
        </button>
      )}
      {folder && (
        <>
          <Scrim player={player} />
          <Layer scene={scene} cls="ios-folder">
            <h2>Productivity</h2>
            <div className="ios-grid frost">
              {appNames.map((n) => (
                <button key={n} onClick={() => open(n)}>
                  <Icon name={n} size="min(16cqw,60px)" />
                  {n}
                </button>
              ))}
            </div>
          </Layer>
        </>
      )}
      {(menu || dock || ask || id === 'search') && (
        <div className="ios-files frost">
          <div className="ios-heading">
            <Icon name="Files" size={36} />
            <h2>{['Recents', 'Shared', 'Downloads'][choice]}</h2>
          </div>
          <div className="ios-file-grid">
            {projects.map((title, i) => (
              <button key={title} onClick={() => open(title)}>
                <img src={cover((i + choice) % 3)} alt="" />
                {title}
              </button>
            ))}
          </div>
        </div>
      )}
      {menu && (
        <>
          <Pull top player={player} label="Show menu bar" />
          <Layer scene={scene} cls="sample-menubar frost">
            <strong>Files</strong>
            {['Recents', 'Shared', 'Downloads'].map((name, i) => (
              <button
                aria-pressed={i === choice}
                key={name}
                onClick={() => {
                  choose(i)
                  close()
                }}
              >
                {name}
              </button>
            ))}
          </Layer>
        </>
      )}
      {dock && (
        <>
          <Pull player={player} />
          <Layer scene={scene} cls="action-dock frost">
            {appNames.map((name) => (
              <button key={name} aria-label={name} onClick={() => open(name)}>
                <Icon name={name} size="min(11cqw,57px)" />
              </button>
            ))}
          </Layer>
        </>
      )}
      {(ask || id === 'search') && (
        <>
          <Pull top player={player} />
          <button className="ios-assist-trigger frost" onClick={() => player.go(!player.active)}>
            {ask ? (
              <>
                <AudioLines size={20} />
                {player.active ? 'Dismiss Siri' : 'Ask Siri'}
              </>
            ) : (
              <>
                <Search size={18} />
                Search
              </>
            )}
          </button>
        </>
      )}
      {ask && (
        <AssistantReveal
          {...motion(scene)}
          originX={33}
          phase={phase}
          speed={player.paused ? 0 : 1}
          level={0.55}
          size={106}
          reflection={
            <div className="ios-reflection">
              <Wallpaper />
            </div>
          }
        >
          <div className="ios-heading">
            <Icon name="Files" size={32} />
            <strong>Files</strong>
            <Round label="Dismiss assistant" icon={X} action={close} />
          </div>
          <p>You have three recent projects.</p>
          {projects.map((name) => (
            <button key={name} className="ios-row" onClick={() => open(name)}>
              {name}
              <ChevronRight />
            </button>
          ))}
        </AssistantReveal>
      )}
      {id === 'search' && (
        <>
          <Scrim player={player} />
          <SearchReveal
            {...motion(scene)}
            value={query}
            onChange={search}
            onDismiss={close}
            placeholder="Find anything..."
            onSubmit={() => docs.length && open(docs[0])}
            originX={scene.device === 'ipad' ? 33 : 50}
            autoFocus={!player.scrubbing}
          >
            <h4>{query ? 'Results' : 'Siri Suggestions'}</h4>
            {docs.map((name) => (
              <button key={name} className="sample-row ios-row" onClick={() => open(name)}>
                <img src={cover(projects.indexOf(name))} alt="" />
                {name}
                <ChevronRight />
              </button>
            ))}
            {!docs.length && <p>No matching files</p>}
          </SearchReveal>
        </>
      )}
      {selected && (
        <div className="ios-selected frost">
          <Round icon={X} label="Done" action={() => select('')} />
          {projects.includes(selected) ? (
            <img alt={selected} src={cover(projects.indexOf(selected))} />
          ) : (
            <Icon name={selected} size={80} />
          )}
          <h2>{selected}</h2>
        </div>
      )}
    </>
  )
}

function PlayerScene(scene: Scene) {
  const { id, player } = scene
  const [song, choose] = useState(0)
  const [playing, toggle] = useState(false)
  const [time, seek] = useState(42)
  const [settings, change] = useState([false, true, true, false])
  const [bright, dim] = useState(72)
  const [volume, adjust] = useState(42)
  const control = id === 'control'
  useEffect(() => {
    if (!playing) return
    const handle = setInterval(() => seek((v) => (v + 1) % 195), 1000)
    return () => clearInterval(handle)
  }, [playing])
  function next(step: number) {
    choose((song + step + 3) % 3)
    seek(0)
  }
  const transport = (
    <div className="ios-transport">
      <button aria-label="Previous track" onClick={() => next(-1)}>
        <SkipBack fill="currentColor" />
      </button>
      <button aria-label={playing ? 'Pause track' : 'Play track'} onClick={() => toggle(!playing)}>
        {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
      </button>
      <button aria-label="Next track" onClick={() => next(1)}>
        <SkipForward fill="currentColor" />
      </button>
    </div>
  )
  const album = (
    <div className="ios-heading">
      <img alt="" src={cover(song)} />
      <div>
        <strong>{works[song]}</strong>
        <small>Horizon</small>
      </div>
    </div>
  )
  const keys = [Plane, Wifi, Bluetooth, Moon]
  return (
    <>
      <div
        className="ios-player-bg"
        style={{
          backgroundColor: '#f4f4f6',
          filter: 'brightness(' + (bright + 28) + '%)',
        }}
      />
      {control ? (
        <>
          <Pull top player={player} label="Control Center" cls="ios-control-pull">
            <SlidersHorizontal size={21} />
          </Pull>
          <Scrim player={player} />
          <Layer scene={scene} cls="ios-controls">
            <div className="ios-connect frost">
              {keys.map((Glyph, i) => (
                <button
                  key={i}
                  aria-label={['Airplane Mode', 'Wi-Fi', 'Bluetooth', 'Focus'][i]}
                  aria-pressed={settings[i]}
                  onClick={() => change((values) => values.map((v, j) => (j === i ? !v : v)))}
                >
                  <Glyph />
                </button>
              ))}
            </div>
            <div className="ios-media frost">
              {album}
              {transport}
            </div>
            <div className="ios-levels">
              {[Sun, Volume2].map((Glyph, i) => {
                const level = i ? volume : bright
                return (
                  <label className="frost" key={i}>
                    <span style={{ transform: 'scaleY(' + level / 100 + ')' }} />
                    <Glyph />
                    <input
                      aria-label={i ? 'Volume' : 'Brightness'}
                      type="range"
                      value={level}
                      onChange={(e) => (i ? adjust : dim)(+e.target.value)}
                    />
                  </label>
                )
              })}
            </div>
            <button
              className="ios-focus frost"
              aria-pressed={settings[3]}
              onClick={() => change((s) => [...s.slice(0, 3), !s[3]])}
            >
              <Moon fill="currentColor" />
              {settings[3] ? 'Focus On' : 'Focus'}
            </button>
            <button className="ios-output frost" onClick={() => adjust(volume ? 0 : 42)}>
              <Volume2 />
              {volume ? 'Mute' : 'Unmute'}
            </button>
          </Layer>
        </>
      ) : (
        <>
          <div className="ios-now">
            <img src={cover(song)} alt="" />
            <h2>{works[song]}</h2>
            <span>Horizon</span>
          </div>
          <button className="ios-capsule" aria-label="Expand activity" onClick={() => player.go(true)}>
            <img alt="" src={cover(song)} />
            <AudioLines size={18} />
          </button>
          <Scrim player={player} />
          <Layer scene={scene} cls="ios-island">
            {album}
            <input
              aria-label="Track progress"
              type="range"
              max="195"
              value={time}
              onChange={(e) => seek(+e.target.value)}
              style={{ backgroundSize: (time / 195) * 100 + '% 100%' }}
            />
            {transport}
          </Layer>
        </>
      )}
    </>
  )
}

function SpatialScene(scene: Scene) {
  const { id, player } = scene
  const [current, choose] = useState(0)
  const wide = scene.device === 'ipad'
  const unlock = id === 'unlock'
  const switching = id === 'switcher'
  const p = clamp(player.position)
  const names = ['Photos', 'Notes', 'Weather']
  const drag = useDragTransition<HTMLButtonElement>({
    progress: player.position,
    distance: 210,
    direction: 'up',
    onProgress: player.seek,
    onRelease: player.go,
    threshold: 0.28,
  })
  const page = (i: number) => (
    <div className={'ios-app-card app' + i}>
      <div className="ios-heading">
        <Icon name={names[i]} size={35} />
        <b>{names[i]}</b>
      </div>
      {i === 0 ? (
        <img src={cover(1)} alt="Blue hour" />
      ) : i === 1 ? (
        <>
          <h2>Weekend plans</h2>
          {['Pack a lunch', 'Meet at the trailhead', 'Walk to the lake'].map((name) => (
            <p key={name}>
              <CircleCheck size={20} />
              {name}
            </p>
          ))}
        </>
      ) : (
        <>
          <Sun size={50} />
          <h2>Cupertino</h2>
          <strong>72°</strong>Sunny
        </>
      )}
    </div>
  )
  return (
    <>
      {unlock ? (
        <>
          <div className="ios-unlocked">
            <LockOpen size={32} />
            <button disabled={!player.active} className="frost" onClick={() => player.go(false)}>
              Lock
            </button>
          </div>
          <Layer scene={scene} cls="cover">
            <button
              disabled={player.active && !player.paused}
              className="ios-cover"
              {...drag.bind}
              onClick={(e) => {
                if (!e.detail || !drag.dragged.current) player.go(true)
              }}
            >
              <Lock size={22} fill="currentColor" />
              <span>Monday, June 8</span>
              <strong>9:41</strong>
              <small>Swipe up to open</small>
              <i />
            </button>
          </Layer>
        </>
      ) : (
        <>
          {switching &&
            [1, 2].map((offset, i) => (
              <button
                key={offset}
                className={'ios-other side-' + i}
                aria-label={'Switch to ' + names[(current + offset) % 3]}
                style={{
                  opacity: p,
                  transform:
                    'translateX(' +
                    p * (wide ? (i ? 34 : -34) : i ? -9 : -21) +
                    '%) scale(' +
                    (wide ? 0.29 : i ? 0.64 : 0.56) +
                    ')',
                }}
                disabled={!player.active}
                onClick={() => {
                  choose((current + offset) % 3)
                  player.go(false)
                }}
              >
                {page((current + offset) % 3)}
              </button>
            ))}
          <Layer
            scene={scene}
            style={switching && wide ? { scale: 1 - p * 0.24 } : undefined}
            cls={switching ? 'overview-card' : 'window-card'}
          >
            {page(current)}
            {switching && player.active && (
              <button
                className="ios-restore"
                aria-label={'Switch to ' + names[current]}
                onClick={() => player.go(false)}
              />
            )}
            <button
              className="ios-window-control"
              aria-label={
                player.active ? 'Restore window' : switching ? 'Show overview' : 'Float window'
              }
              onClick={() => player.go(!player.active)}
            >
              {player.active ? <Maximize2 size={20} /> : <Minimize2 size={20} />}
            </button>
            {switching && <Pull player={player} label="Show recent apps" />}
          </Layer>
        </>
      )}
    </>
  )
}

export function IOSPreview(scene: Scene) {
  const { id, device } = scene
  const Page = ['tab', 'drawer', 'swipeAction'].includes(id)
    ? MailScene
    : ['push', 'switch', 'disclosure'].includes(id)
      ? SettingsScene
      : ['press', 'keyboard', 'notification'].includes(id)
        ? MessagesScene
        : ['unlock', 'switcher', 'window'].includes(id)
          ? SpatialScene
          : ['siri', 'search', 'menuBar', 'folder', 'dock'].includes(id)
            ? LibraryScene
            : ['control', 'island'].includes(id)
              ? PlayerScene
              : PhotoScene
  return (
    <div className="component-preview ios-preview">
      <div className={'example-stage ' + (device === 'ipad' ? 'wide' : 'compact')} data-stage>
        <div className="example-workspace ios-canvas" data-example={id}>
          <Page {...scene} />
        </div>
      </div>
    </div>
  )
}
