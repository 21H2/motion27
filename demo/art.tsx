import { Sun, Cloud, Navigation } from 'lucide-react'
import { memo, useId } from 'react'
import FaceTime from './media/apple/FaceTime.png'
import Calendar from './media/apple/Calendar.png'
import Photos from './media/apple/Photos.png'
import Camera from './media/apple/Camera.png'
import Mail from './media/apple/Mail.png'
import Notes from './media/apple/Notes.png'
import Reminders from './media/apple/Reminders.png'
import Clock from './media/apple/Clock.png'
import Maps from './media/apple/Maps.png'
import Weather from './media/apple/Weather.png'
import Books from './media/apple/Books.png'
import Health from './media/apple/Health.png'
import Wallet from './media/apple/Wallet.png'
import Settings from './media/apple/Settings.png'
import Files from './media/apple/Files.png'
import Podcasts from './media/apple/Podcasts.png'
import Phone from './media/apple/Phone.png'
import Safari from './media/apple/Safari.png'
import Messages from './media/apple/Messages.png'
import Music from './media/apple/Music.png'
import TV from './media/apple/TV.png'
import Calculator from './media/apple/Calculator.png'
import Shortcuts from './media/apple/Shortcuts.png'
import VoiceMemos from './media/apple/Voice_Memos.png'

// This order also determines the reference studio's grid and dock.
const artwork: Record<string, string> = {
  FaceTime,
  Calendar,
  Photos,
  Camera,
  Mail,
  Notes,
  Reminders,
  Clock,
  Maps,
  Weather,
  Books,
  Health,
  Wallet,
  Settings,
  Files,
  Podcasts,
  Phone,
  Safari,
  Messages,
  Music,
  TV,
  Calculator,
  Shortcuts,
  'Voice Memos': VoiceMemos,
}
export const apps = Object.keys(artwork)

export const Wallpaper = memo(function Wallpaper() {
  const id = useId()
  return (
    <svg className="wallpaper" viewBox="0 0 420 890" preserveAspectRatio="none" aria-hidden>
      <defs>
        {[
          ['#1724a5', '#3454ff', '#ae84ff', '#fddddd', '#ff8c75'],
          ['#060943', '#152399', '#5468ff', '#cda8ff', '#ffd8e1'],
          ['#391283', '#6c2cc4', '#b456e4', '#ff9588', '#ffdad1'],
          ['#060545', '#2411a0', '#5950f8', '#c5a0ff', '#fff4ff'],
          ['#05051b', '#180334', '#4d1f9c', '#9969ff', '#ffdad5'],
          ['#151065', '#2551fd', '#6caaff', '#dbedff'],
          ['#06021c', '#160646', '#3e20ab', '#8870ff', '#ffa2dd'],
        ].map((stops, i) => (
          <linearGradient
            key={i}
            id={id + i}
            x1={i === 0 ? '.4' : '.2'}
            x2={i === 0 ? '1' : '.85'}
            y1={i === 0 ? '0' : '1'}
            y2={i === 0 ? '1' : '0'}
          >
            {stops.map((s, j) => (
              <stop key={s} offset={j / (stops.length - 1)} stopColor={s} />
            ))}
          </linearGradient>
        ))}
        <filter id={id + 'blur'}>
          <feGaussianBlur stdDeviation="20" />
        </filter>
      </defs>
      <rect width="420" height="890" fill={`url(#${id}0)`} />
      <path fill={`url(#${id}1)`} d="M-30 -20H440C270 60 292 236 110 332C14 390 -25 440 -30 481Z" />
      <path
        fill="#ffc4f4"
        filter={`url(#${id}blur)`}
        d="M-30 440C240 230 300 196 350 32C338 293 92 356 -30 502Z"
      />
      <path fill={`url(#${id}2)`} d="M-20 450C160 355 370 230 467 0V900H-20" />
      <path fill="#ff927c" filter={`url(#${id}blur)`} d="M-30 698C100 397 430 470 460 60L470 550Z" />
      <path fill={`url(#${id}3)`} d="M-20 650C82 369 410 474 455 182V900H-20" />
      <path fill={`url(#${id}4)`} d="M-18 720C25 525 405 541 449 305V910H-18" />
      <path fill={`url(#${id}5)`} d="M-12 836C148 600 392 592 460 379V900H-12" />
      <path fill={`url(#${id}6)`} d="M-20 745C124 740 183 764 446 514V950H-20" />
    </svg>
  )
})

export const Icon = memo(function Icon({ name, size = 62 }: { name: string; size?: number | string }) {
  const compact = name === 'Clock' || name === 'Settings' || name === 'Calculator'
  return (
    <span className="app-icon" style={{ width: size, aspectRatio: '1' }} aria-hidden>
      <img src={artwork[name]} alt="" draggable={false} data-compact={compact || undefined} />
    </span>
  )
})

export function Widgets({ launch }: { launch: (s: string, el: HTMLElement) => void }) {
  return (
    <div className="widgets">
      <button onClick={(e) => launch('Weather', e.currentTarget.firstElementChild as HTMLElement)}>
        <WidgetFace name="Weather" />
        Weather
      </button>
      <button onClick={(e) => launch('Calendar', e.currentTarget.firstElementChild as HTMLElement)}>
        <WidgetFace name="Calendar" />
        Calendar
      </button>
    </div>
  )
}

export function WidgetFace({ name }: { name: string }) {
  return name === 'Weather' ? (
    <span className="weather widget">
      <b>
        Cupertino <Navigation size={12} fill="white" />
      </b>
      <strong>72°</strong>
      <span className="wicon">
        <Sun fill="#ffe340" stroke="#ffe340" size={21} />
        <Cloud size={23} fill="white" stroke="white" />
      </span>
      Partly Cloudy
      <br />
      H:76° L:58°
    </span>
  ) : (
    <span className="calendar widget">
      <b>SEPTEMBER</b>
      <span className="dates">
        {'SMTWTFS'.split('').map((d, i) => (
          <b key={i}>{d}</b>
        ))}
        {Array.from({ length: 35 }, (_, i) => (
          <span key={i} className={i === 13 ? 'today' : ''}>
            {i > 1 && i < 32 ? i - 1 : ''}
          </span>
        ))}
      </span>
    </span>
  )
}
