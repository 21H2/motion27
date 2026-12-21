import { useState, useRef, useCallback, useEffect, useLayoutEffect } from 'react'
import {
  AppTransition,
  sampleSpring,
  presets,
  type AppGesture,
  Spotlight,
  SiriOrb,
  clamp,
  useDragTransition,
  useAppSwipe,
  type SiriPhase,
  type Device,
  type Preset,
} from '../src'
import { Icon, apps, Wallpaper, Widgets } from './art'
import { Status, AppView, WeatherCard, Scene, DockView, KeyboardView } from './scenes'
type Departure = {
  key: number
  source: { current: HTMLElement }
  name: string
  position: number
  velocity: number
  gesture?: AppGesture
}
function Departing({
  flight,
  speed,
  pad,
  done,
}: {
  flight: Departure
  speed: number
  pad: boolean
  done: (key: number) => void
}) {
  const [pose, setPose] = useState({ position: flight.position, velocity: flight.velocity })
  const current = useRef(pose)
  useEffect(() => {
    let id = 0,
      then = performance.now()
    const run = (now: number) => {
      const step = sampleSpring((now - then) * speed, presets.close, current.current, 0)
      then = now
      current.current = step
      if (step.position <= 0.001) return done(flight.key)
      setPose(step)
      id = requestAnimationFrame(run)
    }
    if (speed > 0) id = requestAnimationFrame(run)
    return () => cancelAnimationFrame(id)
  }, [flight, speed, done])
  return (
    <AppTransition
      layout="measured"
      source={flight.source}
      backdrop={false}
      device={pad ? 'ipad' : 'iphone'}
      gesture={flight.gesture}
      open={false}
      returning
      velocity={pose.velocity}
      progress={pose.position}
      icon={
        <div className="iconCover">
          <Icon name={flight.name} size="100%" />
        </div>
      }
    >
      <AppView name={flight.name} />
      <Status pad={pad} hidden={false} />
      {!pad && <i className="handle" />}
    </AppTransition>
  )
}

type Props = {
  device: Device
  id: Preset
  p: number
  velocity: number
  cornerLag: number
  scrubbing?: boolean
  active: boolean
  setActive: (v: boolean, velocity?: number) => void
  seek: (p: number) => void
  speed: number
  phase: SiriPhase
  reduce: boolean
  switchDemo: (id: Preset) => void
}
export function Simulator({
  device,
  id,
  p,
  velocity,
  cornerLag,
  active,
  scrubbing,
  setActive,
  seek,
  speed,
  phase,
  reduce,
  switchDemo,
}: Props) {
  const pad = device === 'ipad',
    launch = id === 'launch' || id === 'close',
    search = id === 'search',
    siri = id === 'siri'
  const [typed, type] = useState(''),
    [origin, from] = useState(50),
    [name, choose] = useState(pad ? 'Weather' : 'Music'),
    [zoom, scale] = useState(1)
  const [caps, shift] = useState(false),
    [numeric, numbers] = useState(false)
  const stage = useRef<HTMLDivElement>(null),
    screen = useRef<HTMLDivElement>(null),
    scene = useRef<HTMLDivElement>(null),
    wallpaper = useRef<HTMLDivElement>(null),
    home = useRef<HTMLDivElement>(null),
    icon = useRef<HTMLElement | null>(null)
  const w = pad ? 1194 : 393,
    h = pad ? 834 : 852,
    border = pad ? 27 : 12
  const q = clamp(p)
  useLayoutEffect(() => {
    const el = stage.current!
    const measure = () =>
      scale(
        Math.min(
          (el.clientWidth - 16) / (w + 2 * border),
          (el.clientHeight - 16) / (h + 2 * border),
          pad ? 1.05 : 1.15,
        ),
      )
    const observer = new ResizeObserver(measure)
    measure()
    observer.observe(el)
    return () => observer.disconnect()
  }, [w, h, border])
  useEffect(() => {
    if (!active && search) type('')
  }, [active, search])
  const [leaving, setLeaving] = useState<Departure[]>([])
  const serial = useRef(0)
  const remove = useCallback(
    (key: number) => setLeaving((list) => list.filter((f) => f.key !== key)),
    [],
  )
  function openApp(n: string, el: HTMLElement) {
    if (!launch) return
    const previous = icon.current
    if (previous && previous !== el && appP > 0.001 && !reduce) {
      const flight = {
        key: ++serial.current,
        source: { current: previous },
        position: appP,
        velocity: id === 'close' ? -velocity : velocity,
        name,
        gesture: swipe.gesture,
      }
      setLeaving((list) => [...list.filter((f) => f.source.current !== el), flight])
      seek(id === 'launch' ? 0 : 1)
      swipe.restart()
    } else {
      setLeaving((list) => list.filter((f) => f.source.current !== el))
      swipe.restart(appP)
    }
    icon.current = el
    choose(n)
    setActive(id === 'launch', 0)
  }
  const appP = !launch ? 0 : id === 'close' ? 1 - p : p
  const isApp = launch && (id === 'close' ? !active : active)
  const swipe = useAppSwipe({
    enabled: isApp,
    progress: appP,
    onProgress: (value) => seek(id === 'close' ? 1 - value : value),
    onRelease: (open, speed) =>
      setActive(id === 'close' ? !open : open, id === 'close' ? -speed : speed),
  })
  const regular = useDragTransition({
    progress: q,
    distance: 185,
    onProgress: seek,
    onRelease: setActive,
    onCancel: () => setActive(active),
    direction: (e) => {
      const rect = screen.current!.getBoundingClientRect(),
        y = (e.clientY - rect.top) / rect.height
      if ((search || siri) && y < 0.28) {
        if (!active) from(((e.clientX - rect.left) / rect.width) * 100)
        return 'down'
      }
      return id === 'unlock' ? 'up' : null
    },
  })
  const { bind, dragged: suppress } = launch ? swipe : regular
  const isOverlay = !(launch || siri || search)
  const results = apps
    .filter((a) => a.toLowerCase().includes(typed.toLowerCase().trim()))
    .slice(0, pad ? 5 : 4)
  function key(k: string) {
    if (k === '↑') shift(!caps)
    else if (k === '123' || k === 'ABC') numbers(!numeric)
    else if (k === 'return') submit()
    else
      type(k === '⌫' ? typed.slice(0, -1) : typed + (k === 'space' ? ' ' : caps ? k.toUpperCase() : k))
  }
  function submit() {
    if (typed.trim() && results.length === 0) switchDemo('siri')
    else if (results.length) showResult(results[0])
  }
  const [result, showResult] = useState('')
  useEffect(() => {
    if (!active) showResult('')
  }, [active])
  return (
    <div ref={stage} className="stage">
      <div
        className={'hardware ' + (pad ? 'pad' : 'phone')}
        style={{
          width: w + border * 2,
          height: h + border * 2,
          padding: border,
          transform: 'translate(-50%,-50%) scale(' + zoom + ')',
        }}
      >
        <div
          ref={screen}
          className="screen"
          style={{ width: w, height: h }}
          {...bind}
          onClickCapture={(e) => {
            if (suppress.current) {
              e.stopPropagation()
              suppress.current = false
              return
            }
            if (isOverlay || siri) {
              e.stopPropagation()
              setActive(!active)
            } else if (search && !active) {
              e.stopPropagation()
              setActive(true)
            } else if (isApp) {
              e.stopPropagation()
              setActive(id === 'close')
            }
          }}
        >
          <div
            ref={scene}
            style={{ willChange: launch ? 'filter' : undefined, position: 'absolute', inset: 0 }}
          >
            <div
              ref={wallpaper}
              style={{ willChange: launch ? 'transform' : undefined, position: 'absolute', inset: 0 }}
            >
              <Wallpaper />
            </div>
            <div
              className="home"
              ref={home}
              style={
                {
                  willChange: launch ? 'transform' : undefined,
                  opacity: id === 'unlock' ? q : 1,
                  transform: id === 'unlock' ? 'scale(' + (1.23 - 0.23 * q) + ')' : undefined,
                } as React.CSSProperties
              }
              aria-hidden={isOverlay || isApp || search || siri}
            >
              <Widgets launch={openApp} />
              <div className="apps">
                {apps.slice(0, pad ? 24 : 16).map((n) => (
                  <button
                    key={n}
                    aria-label={n}
                    onClick={(e) => openApp(n, e.currentTarget.firstElementChild as HTMLElement)}
                  >
                    <span
                      ref={(el) => {
                        if (pad && n === 'Weather' && el && !icon.current) icon.current = el
                      }}
                      style={{ display: 'block' }}
                    >
                      <Icon name={n} size={pad ? 65 : 62} />
                    </span>
                    {n}
                  </button>
                ))}
              </div>
              {!pad && (
                <button className="searchPill glass" onClick={() => switchDemo('search')}>
                  <svg viewBox="0 0 24 24" width="13" stroke="white" fill="none" strokeWidth="2.8">
                    <circle cx="10" cy="10" r="7" />
                    <path d="M15 15l7 7" />
                  </svg>{' '}
                  Search
                </button>
              )}
              <DockView
                pad={pad}
                onApp={openApp}
                start={(el) => {
                  if (!pad && !icon.current) icon.current = el
                }}
              />
              {launch && <Status pad={pad} hidden={false} />}
            </div>
          </div>
          {launch &&
            !reduce &&
            leaving.map((f) => (
              <Departing key={f.key} flight={f} pad={pad} speed={speed} done={remove} />
            ))}
          {launch && (
            <AppTransition
              layout="measured"
              key={name}
              device={device}
              cornerLag={cornerLag}
              source={icon}
              home={home}
              wallpaper={wallpaper}
              scene={scene}
              style={
                {
                  '--m27-icon-fill':
                    name === 'Music' ? '#e9002e' : name === 'Safari' ? '#fafafa' : '#12cb44',
                } as React.CSSProperties
              }
              open={isApp}
              returning={scrubbing ? id === 'close' : undefined}
              progress={appP}
              gesture={scrubbing ? undefined : swipe.gesture}
              velocity={id === 'close' ? -velocity : velocity}
              icon={
                <div className="iconCover">
                  <Icon name={name} size="100%" />
                </div>
              }
            >
              <AppView name={name} />
              <Status pad={pad} hidden={false} />
              {!pad && <i className="handle" />}
            </AppTransition>
          )}
          {isOverlay && <Scene id={id} p={p} active={active} pad={pad} />}
          <Status
            pad={pad}
            hidden={
              launch ||
              (!pad && (search || siri || id === 'island') && q > 0.2) ||
              (id === 'unlock' && q < 0.2)
            }
          />
          {!pad && <div className="island" style={{ opacity: id === 'island' ? 1 - q : 1 }} />}
          {siri && (
            <SiriOrb
              layout="measured"
              reflection={
                pad ? (
                  <>
                    <Wallpaper />
                    <div className="home">
                      <Widgets launch={() => {}} />
                    </div>
                  </>
                ) : undefined
              }
              phase={phase}
              speed={speed}
              reducedMotion={reduce}
              originX={origin}
              device={device}
              open={active}
              progress={p}
            >
              Partly cloudy in Cupertino today.
              <WeatherCard />
            </SiriOrb>
          )}
          {search && !result && (
            <Spotlight
              layout="measured"
              device={device}
              originX={origin}
              open={active}
              progress={p}
              value={typed}
              onChange={type}
              onDismiss={() => setActive(false)}
              onVoice={() => switchDemo('siri')}
              onSubmit={submit}
              keyboard={!pad && <KeyboardView type={key} caps={caps} numeric={numeric} />}
            >
              <div className="results">
                {results.length ? (
                  results.map((a) => (
                    <button key={a} onClick={() => showResult(a)}>
                      <Icon name={a} />
                      {a}
                    </button>
                  ))
                ) : (
                  <button onClick={() => switchDemo('siri')}>Ask Siri</button>
                )}
              </div>
            </Spotlight>
          )}
          {search && result && (
            <div className="result" onClick={() => showResult('')}>
              <AppView name={result} />
            </div>
          )}
          {!pad && <i className="handle" style={{ opacity: id === 'unlock' ? 1 - q : 0 }} />}
        </div>
      </div>
    </div>
  )
}
