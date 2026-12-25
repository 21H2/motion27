import { memo } from 'react'
import FaceTime from './media/ios27/FaceTime.webp'
import Calendar from './media/ios27/Calendar.webp'
import Photos from './media/ios27/Photos.webp'
import Camera from './media/ios27/Camera.webp'
import Mail from './media/ios27/Mail.webp'
import Notes from './media/ios27/Notes.webp'
import Reminders from './media/ios27/Reminders.webp'
import Clock from './media/ios27/Clock.webp'
import News from './media/ios27/News.webp'
import TV from './media/ios27/TV.webp'
import Games from './media/ios27/Games.webp'
import Shortcuts from './media/ios27/Shortcuts.webp'
import Maps from './media/ios27/Maps.webp'
import Health from './media/ios27/Health.webp'
import Wallet from './media/ios27/Wallet.webp'
import Files from './media/ios27/Files.webp'
import Phone from './media/ios27/Phone.webp'
import Safari from './media/ios27/Safari.webp'
import Messages from './media/ios27/Messages.webp'
import Music from './media/ios27/Music.webp'
import Weather from './media/ios27/Weather.webp'
import FindMy from './media/ios27/FindMy.webp'
import Books from './media/ios27/Books.webp'
import Podcasts from './media/ios27/Podcasts.webp'
import Home from './media/ios27/Home.webp'
import Translate from './media/ios27/Translate.webp'
import Calculator from './media/ios27/Calculator.webp'
import VoiceMemos from './media/ios27/VoiceMemos.webp'

// Official iOS 27 Liquid Glass icons from Apple's App Store artwork.
export const ios27Artwork: Record<string, string> = {
  FaceTime,
  Calendar,
  Photos,
  Camera,
  Mail,
  Notes,
  Reminders,
  Clock,
  News,
  TV,
  Games,
  Shortcuts,
  Maps,
  Health,
  Wallet,
  Files,
  Phone,
  Safari,
  Messages,
  Music,
  Weather,
  'Find My': FindMy,
  Books,
  Podcasts,
  Home,
  Translate,
  Calculator,
  'Voice Memos': VoiceMemos,
}

export const PhoneIcon = memo(function PhoneIcon({
  name,
  size = 60,
}: {
  name: string
  size?: number | string
}) {
  return (
    <span className="app-icon gp-ios-icon" style={{ width: size, aspectRatio: '1' }} aria-hidden>
      <img src={ios27Artwork[name]} alt="" draggable={false} loading="lazy" decoding="async" />
    </span>
  )
})
