import {
  Maximize2,
  MousePointerClick,
  PanelLeft,
  PanelTop,
  BellRing,
  ChevronDown,
  ListMinus,
} from 'lucide-react'
import { entries } from './catalog'
import type { Preset } from '../src'
const labels: Partial<Record<Preset, [string, string, string]>> = {
  launch: [
    'Genie open',
    'The far edge opens first. The rest of the panel stretches out of the selected icon.',
    'Try a short, slow pull from the bottom, then a quick flick. You can catch the panel mid-launch.',
  ],
  close: [
    'Genie close',
    'The panel folds into its icon. A faster swipe gives it a tighter bend and more rebound.',
    'Swipe up or click the close button. Open a different icon to change the return path.',
  ],
  switcher: [
    'Overview',
    'Pull the active surface back to reveal the card stack.',
    'Swipe up on Photos, then choose another app in the stack.',
  ],
  folder: [
    'Collection',
    'Reveal a group around a fixed center point.',
    'Open Productivity and select an app. Tap outside the folder to close it.',
  ],
  unlock: [
    'Cover reveal',
    'Lift an overlay to reveal the content underneath.',
    'Drag the Lock Screen upward. Tap Lock to start again.',
  ],
  search: [
    'Search reveal',
    'A top-edge reveal for a fixed-width search box and result list.',
    'Pull down from the top or tap Search. Try typing “Review”.',
  ],
  siri: [
    'Glass drop',
    'A liquid neck stretches from the top edge and separates into a glass lens.',
    'Pull down or tap Ask Siri. Try the listening, thinking and answer phases.',
  ],
  island: [
    'Expandable capsule',
    'Expand a compact activity into a larger control surface.',
    'Tap the compact player. Use the playback controls or drag the track position.',
  ],
  control: [
    'Quick controls',
    'Reveal controls from the trailing corner.',
    'Pull down from the upper right. Drag the brightness control or toggle Focus.',
  ],
  notification: [
    'Notification',
    'Slide a message into view from the upper edge.',
    'Tap the banner to preview the incoming message in the conversation.',
  ],
  sheet: [
    'Sheet',
    'Slide a panel from below, or bring it into focus on a wide surface.',
    'Tap Share in Photos. Drag the sheet down by its handle to dismiss it.',
  ],
  popover: [
    'Popover',
    'Reveal a compact anchored panel.',
    'Use the top-right button to change the order of the photos.',
  ],
  push: [
    'Navigation push',
    'Slide a detail view over an existing screen.',
    'Open Notifications in Settings, then use the back button to return.',
  ],
  menu: [
    'Context menu',
    'Reveal actions at a stable anchor with a soft focus transition.',
    'Tap the ellipsis to favorite, save or move the selected photo.',
  ],
  alert: [
    'Alert',
    'Present a centered confirmation with gentle overshoot.',
    'Tap the trash icon. Confirm deletion, then try Undo.',
  ],
  keyboard: [
    'Input panel',
    'Bring an accessory up from the bottom edge.',
    'Tap the message field. The preview keyboard works locally.',
  ],
  switch: [
    'Toggle',
    'Spring the thumb across a fixed track.',
    'Toggle Allow Notifications. Try the alert styles and sound switches.',
  ],
  dock: [
    'Dock reveal',
    'Slide a floating action bar upward from the lower edge.',
    'Swipe up from the handle, then choose an app in the Dock.',
  ],
  window: [
    'Window transition',
    'Move a full-size surface into an overview without changing its content layout.',
    'Use the upper-right control to switch between floating and full size.',
  ],
  menuBar: [
    'Menu bar',
    'Reveal a row of commands without shifting surrounding layout.',
    'Pull down from the top right and choose a Files view.',
  ],
}
export const libraryEntries = [
  {
    id: 'expand',
    title: 'Button expand',
    description: 'A button unfolds into a panel and folds back to its original position.',
    action: 'Click Download, then press Esc mid-flight to reverse the motion.',
    Icon: Maximize2,
  },
  ...entries.map((e) => {
    const [title, description, action] = labels[e.id]!
    return { ...e, title, description, action }
  }),
  {
    id: 'press',
    title: 'Press feedback',
    description: 'Compress a control on contact and spring back on release.',
    action: 'Press and hold the reply. Release to add it to the local preview.',
    Icon: MousePointerClick,
  },
  {
    id: 'drawer',
    title: 'Drawer',
    description: 'Bring a side panel into view with an interruptible horizontal spring.',
    action: 'Open the sidebar to switch mailboxes.',
    Icon: PanelLeft,
  },
  {
    id: 'tab',
    title: 'Tab indicator',
    description: 'Move a selected-state marker across a stable tab row.',
    action: 'Switch between All Mail and Flagged.',
    Icon: PanelTop,
  },
  {
    id: 'toast',
    title: 'Toast',
    description: 'Reveal a temporary message from the bottom edge.',
    action: 'Tap the plus button, then undo the change before the banner disappears.',
    Icon: BellRing,
  },
  {
    id: 'disclosure',
    title: 'Disclosure',
    description: 'Reveal content with a clipping mask inside a reserved layout space.',
    action: 'Open Show Previews and choose a notification privacy setting.',
    Icon: ChevronDown,
  },
  {
    id: 'swipeAction',
    title: 'Swipe actions',
    description: 'Pull a row sideways to reveal its action without shifting the list.',
    action: 'Swipe the first email left. Archive it, then try Undo.',
    Icon: ListMinus,
  },
] as const
export const groups = [
  {
    title: 'Spatial',
    ids: ['launch', 'close', 'expand', 'switcher', 'window', 'push', 'folder', 'unlock'],
  },
  { title: 'Overlays', ids: ['sheet', 'popover', 'menu', 'alert', 'notification', 'control'] },
  { title: 'Glass & input', ids: ['siri', 'search', 'island', 'keyboard', 'switch', 'dock', 'menuBar'] },
  { title: 'Interaction', ids: ['press', 'tab', 'drawer', 'toast', 'disclosure', 'swipeAction'] },
] as const
