import { useState, useRef } from 'react'
import { ArrowUpRight, FileText, Folder, Layers, X } from 'lucide-react'
import './component-preview.css'
import './genie.css'
import { DownloadPreview } from './DownloadPreview'
import { IOSPreview } from './iosPreview'
import { cover } from './landscape'
import { AppTransition, useAppSwipe, springFor, type Device, type Preset, type Spring } from '../src'
import { useAppStack } from './useAppStack'
import { usePlayer } from './usePlayer'
const sourceFiles = [
  { title: 'Field notes', type: 'Project', color: '#7651e2', Icon: FileText },
  { title: 'Studio archive', type: 'Collection', color: '#258abe', Icon: Folder },
  { title: 'Review board', type: 'Document', color: '#e76444', Icon: Layers },
]
function ProjectIcon({ file }: { file: (typeof sourceFiles)[number] }) {
  return (
    <div aria-hidden className="project-icon" style={{ backgroundColor: file.color }}>
      <file.Icon strokeWidth={1.65} />
    </div>
  )
}
function Tile({ name }: { name: string }) {
  return (
    <div className="tile" aria-hidden>
      <img alt="" draggable={false} src={cover(sourceFiles.findIndex((f) => f.title === name))} />
    </div>
  )
}
function Project({
  close,
  file = sourceFiles[0],
}: {
  close: () => void
  file?: (typeof sourceFiles)[number]
}) {
  return (
    <div className="project" data-layout>
      <div className="project-top">
        <div>
          <span className="eyebrow">
            {file.type} / 0{sourceFiles.indexOf(file) + 1}
          </span>
          <h2>{file.title}</h2>
        </div>
        <button className="icon-button" aria-label="Close project" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <div className="project-cover" style={{ background: file.color }}>
        <Tile name={file.title} />
      </div>
      <div className="project-body">
        <strong>Overview</strong>
        <p>A place for ideas, observations and work in progress.</p>
        <div className="project-row">
          <FileText size={18} />
          <span>Project brief</span>
          <ArrowUpRight size={15} />
        </div>
        <div className="project-row">
          <FileText size={18} />
          <span>Research notes</span>
          <ArrowUpRight size={15} />
        </div>
      </div>
      <div className="gesture-handle" aria-hidden>
        <span />
        Drag upward to close
      </div>
    </div>
  )
}
type PreviewProps = {
  edge: 'top' | 'bottom'
  id: Preset
  device: Device
  player: ReturnType<typeof usePlayer>
  cornerLag: number
  closeSpring: Spring
  reduced: boolean
  phase: 'listening' | 'thinking' | 'answer'
}
export function ComponentPreview({
  edge,
  id,
  device,
  player,
  cornerLag,
  closeSpring,
  reduced,
  phase,
}: PreviewProps) {
  const { active, position, velocity, seek, go, scrubbing } = player
  const [selectedFile, setSelectedFile] = useState(sourceFiles[0])
  const [sources] = useState(() =>
    sourceFiles.map(() => ({ current: null as HTMLButtonElement | null })),
  )
  const scene = useRef<HTMLDivElement>(null)
  const src = id === 'launch' || id === 'close'
  const collapse = id === 'close'
  const p = collapse ? 1 - position : position
  const opened = collapse ? !active : active
  const swipe = useAppSwipe({
    enabled: src && opened,
    progress: p,
    releaseSpring: closeSpring,
    onProgress: (value) => seek(collapse ? 1 - value : value),
    onRelease: (open, v) => go(collapse ? !open : open, collapse ? -v : v),
  })
  const stack = useAppStack(
    {
      item: selectedFile,
      open: opened,
      position: p,
      velocity: collapse ? -velocity : velocity,
      gesture: scrubbing ? undefined : swipe.gesture,
    },
    closeSpring,
    player.speed,
    reduced,
  )
  if (id === 'expand')
    return <DownloadPreview player={player} device={device} edgePull={cornerLag} reduced={reduced} />
  if (!src) return <IOSPreview {...{ id, device, player, phase, reduced }} />
  return (
    <div className="component-preview genie-preview" data-edge={edge}>
      <div className={'example-stage ' + (device === 'iphone' ? 'compact' : 'wide')} data-stage>
        <div className="example-workspace swipable" {...swipe.bind}>
          <div className="genie-home" ref={scene}>
            <div className="genie-heading">
              <Layers size={23} />
              <strong>Fieldwork</strong>
            </div>
            <div className="project-tray">
              {sourceFiles.map((file, i) => (
                <div key={file.title}>
                  <button
                    ref={sources[i]}
                    data-source
                    aria-label={'Open ' + file.title}
                    onClick={(event) => {
                      if (event.detail && swipe.dragged.current) return
                      const previous = stack.activate((item) => item === file)
                      const from = previous?.position ?? 0
                      setSelectedFile(file)
                      if (previous?.gesture) swipe.restart(from, previous.gesture)
                      else swipe.restart()
                      seek(collapse ? 1 - from : from)
                      go(!collapse, 0)
                    }}
                  >
                    <ProjectIcon file={file} />
                  </button>
                  <span>{file.title}</span>
                </div>
              ))}
            </div>
          </div>
          {stack.flights.map((flight) => (
            <AppTransition
              key={flight.item.title}
              source={sources[sourceFiles.indexOf(flight.item)]}
              scene={scene}
              open={flight.open}
              progress={flight.position}
              device={device}
              returning={scrubbing && flight.item === selectedFile ? collapse : undefined}
              velocity={flight.velocity}
              gesture={flight.gesture}
              cornerLag={cornerLag}
              radius={24}
              dock={edge === 'bottom'}
              reducedMotion={reduced}
              style={{ background: '#17171d' }}
              icon={<ProjectIcon file={flight.item} />}
            >
              <Project close={() => go(collapse)} file={flight.item} />
            </AppTransition>
          ))}
        </div>
      </div>
    </div>
  )
}

export function componentSnippet(
  id: Preset,
  device: Device,
  settings: Spring,
  cornerLag: number,
  edge: 'bottom' | 'top' = 'bottom',
) {
  const profile = `device="${device}" response={${settings.response}} damping={${settings.damping}}`
  const natural = springFor(id, device)
  const custom = settings.response !== natural.response || settings.damping !== natural.damping
  const appOptions = custom ? `, response: ${settings.response}, damping: ${settings.damping}` : ''

  if (id === 'expand')
    return `import { ExpandButton } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Download() {
  return (
    <ExpandButton trigger="Download" label="Download file"
      edgePull={${cornerLag}}${custom ? ' ' + profile.slice(profile.indexOf('response')) : ''}>
      {({ close }) => (
        <>
          <h2>Download file</h2>
          <a href="/wallpaper.png" download onClick={close}>Save PNG</a>
          <button onClick={close}>Cancel</button>
        </>
      )}
    </ExpandButton>
  )
}`
  if (id === 'launch' || id === 'close')
    return `import { useRef } from 'react'
import { AppTransition, useAppLauncher } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function ProjectReveal() {
  const source = useRef<HTMLButtonElement>(null)
  const panel = useAppLauncher({ initialOpen: ${id === 'close'}${appOptions} })
  return (
    <div {...panel.bind} style={{ position: 'relative',
      height: 420, touchAction:'none', overflow: 'hidden' }}>
      <button ref={source} onClick={panel.launch} style={{
        position: 'absolute', ${edge}: 20, right: 24,
        width: 64, height: 64, borderRadius: 16
      }}>Project</button>
      <AppTransition source={source} dock={${edge === 'bottom'}} {...panel.transition}
        ${profile} cornerLag={${cornerLag}} icon={<span>Project</span>}>
        <div style={{ height: '100%', background: 'white', padding: 24 }}>
          <button onClick={panel.close}>Close</button>
          <h2>Project details</h2>
        </div>
      </AppTransition>
    </div>
  )
}`
  if (id === 'siri')
    return `import { useState } from 'react'
import { AssistantReveal } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Assistant() {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ position: 'relative', height: 300 }}>
      <button onClick={() => setOpen(!open)}>Assistant</button>
      <AssistantReveal open={open} ${profile} originX={36}
        phase="listening" level={0.4} />
    </div>
  )
}`
  if (id === 'search')
    return `import { useState } from 'react'
import { SearchReveal } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function SearchPanel() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  return (
    <div style={{ position: 'relative', height: 400 }}>
      <button onClick={() => setOpen(true)}>Search</button>
      <SearchReveal open={open} ${profile} value={query}
        onChange={setQuery} onDismiss={() => setOpen(false)}>
        {['Review board', 'Field notes', 'Studio archive']
          .filter(name => name.toLowerCase().includes(query.toLowerCase()))
          .map(name => <p key={name}>{name}</p>)}
      </SearchReveal>
    </div>
  )
}`
  if (id === 'switch')
    return `import { useState } from 'react'
import { MotionSwitch } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Preference() {
  const [checked, setChecked] = useState(false)
  return <MotionSwitch checked={checked} onChange={setChecked}
    aria-label="Enable notifications" response={${settings.response}} damping={${settings.damping}} />
}`
  const imports = `import { useState } from 'react'
import { MotionSurface } from '@mushe/motion27'
import '@mushe/motion27/styles.css'`

  if (id === 'press')
    return `${imports}

export function Reply({ onReply }: { onReply: () => void }) {
  const [pressed, setPressed] = useState(false)
  return (
    <MotionSurface kind="press" open={pressed} ${profile}
      style={{ display: 'inline-block' }}>
      <button onClick={onReply}
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setPressed(true)
        }}
        onLostPointerCapture={() => setPressed(false)}
        onKeyDown={e => {
          if ([' ', 'Enter'].includes(e.key)) setPressed(true)
        }}
        onKeyUp={() => setPressed(false)}
        onBlur={() => setPressed(false)}>Reply</button>
    </MotionSurface>
  )
}`

  if (id === 'tab')
    return `${imports}

export function MailFilter() {
  const [flagged, setFlagged] = useState(false)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
      <button aria-pressed={!flagged} onClick={() => setFlagged(false)}>All Mail</button>
      <button aria-pressed={flagged} onClick={() => setFlagged(true)}>Flagged</button>
      <MotionSurface kind="tab" open={flagged} ${profile}
        style={{ height: 3, background: '#007aff', borderRadius: 3 }} />
    </div>
  )
}`

  if (id === 'swipeAction')
    return `${imports}
import { useDragTransition } from '@mushe/motion27'

export function MailRow({ archive }: { archive: () => void }) {
  const [open, setOpen] = useState(false)
  const [held, seek] = useState<number>()
  const drag = useDragTransition<HTMLButtonElement>({
    direction: 'left', distance: 88, progress: held ?? Number(open),
    onProgress: seek, onRelease: value => { setOpen(value); seek(undefined) }
  })
  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      <button disabled={!open} onClick={archive}
        style={{ position: 'absolute', right: 0, width: 88, height: '100%' }}>Archive</button>
      <MotionSurface kind="swipeAction" open={open} progress={held} ${profile}>
        <button {...drag.bind} aria-expanded={open}
          onClick={e => { if (!e.detail || !drag.dragged.current) setOpen(!open) }}
          style={{ width: '100%', padding: 16, touchAction: 'pan-y' }}>
          Weekend plans
        </button>
      </MotionSurface>
    </div>
  )
}`

  const [label, content, inset] = {
    switcher: ['Overview', 'Photos', '0'],
    window: ['Float window', 'Weekend plans', '0'],
    unlock: ['Unlock', '9:41', '0'],
    push: ['Notifications', 'Allow Notifications', '0'],
    drawer: ['Mailboxes', 'Inbox · Sent · Archive', '0 25% 0 0'],
    folder: ['Productivity', 'Notes · Files · Mail', '25% 12%'],
    island: ['Now playing', 'Afterglow · Horizon', '8px 15% auto'],
    control: ['Control Center', 'Wi-Fi · Bluetooth · Focus', '8px 8px auto auto'],
    notification: ['New message', 'Maya · See you at the lake!', '8px 8px auto'],
    sheet: ['Share photo', 'Share with Friends', 'auto 0 0'],
    popover: ['Sort photos', 'Newest First · Oldest First', '8px 8px auto auto'],
    menu: ['Photo actions', 'Add to Favorites · Save to Files', '8px auto auto 8px'],
    alert: ['Delete photo', 'Move to Recently Deleted?', '36% 10% auto'],
    keyboard: ['Message', 'Suggested replies', 'auto 0 0'],
    dock: ['Show Dock', 'Photos · Notes · Files', 'auto 12% 8px'],
    menuBar: ['Files menu', 'File · Edit · View', '0 0 auto'],
    toast: ['Add to album', 'Added to Travel', 'auto 12% 8px'],
    disclosure: ['Show Previews', 'Always · When Unlocked · Never', '8px 8px auto'],
  }[id]
  return `${imports}

export function Example() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(!open)}>
        {open ? 'Return' : '${label}'}
      </button>
      <div style={{ position: 'relative', height: 360,
        overflow: 'hidden', background: '#e5e5ea', borderRadius: 22 }}>
        <MotionSurface kind="${id}" open={open} ${profile}
          style={{ position: 'absolute', inset: '${inset}', background: 'white',
            color: '#1c1c1e', padding: 20, borderRadius: 18 }}>
          ${content}
        </MotionSurface>
      </div>
    </>
  )
}`
}
