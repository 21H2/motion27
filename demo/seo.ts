import { glassEntries, type GlassId } from './glassPreview'
import { libraryEntries } from './libraryCatalog'
import {
  SITE_ORIGIN,
  canonicalPath,
  componentPath,
  glassPath,
  type Route,
} from './routes'
import type { Preset } from '../src'

export const AUTHOR = {
  name: 'Umesh Kumar Sharma',
  url: 'https://www.umesh.lol',
}
export const PACKAGE_NAME = '@mushe/motion27'
export const PACKAGE_VERSION = '0.7.0'
export const PRESET_COUNT = 27
export const GLASS_COMPONENT_COUNT = 24
export const EXAMPLE_COUNT = libraryEntries.length + glassEntries.length
export const OG_IMAGE = SITE_ORIGIN + '/og.png'
export const GITHUB_URL = 'https://github.com/21H2/motion27'
export const NPM_URL = 'https://www.npmjs.com/package/@mushe/motion27'
export const CLICKY_URL = 'https://clicky.umesh.lol'
export const STICKIES_URL = 'https://stickies.umesh.lol'

export type PageSeo = {
  path: string
  title: string
  description: string
  h1: string
}

const home: PageSeo = {
  path: '/',
  title: 'iOS Style Animations for React | Motion 27 Library',
  description:
    'Motion 27 is a React motion library with iOS style animations, Genie transitions, interruptible springs and liquid glass React components. Try the live demo.',
  h1: 'UI kit to make beautiful, animated interfaces, faster.',
}

const docs: PageSeo = {
  path: '/docs',
  title: 'Motion 27 Docs: Install Guide for the React Library',
  description:
    'Install @mushe/motion27 and add iOS style animations to React. Copy Genie, spring and liquid glass React component examples from the docs. Try the live demo.',
  h1: 'Motion 27 documentation',
}

const componentCopy: Record<Preset, { title: string; description: string }> = {
  launch: {
    title: 'Genie Animation for React: Open Apps | Motion 27 Demo',
    description:
      'Try a Genie animation in React. Motion 27 opens an app from its icon with interruptible springs, swipe to reverse, and iOS style motion. Try the live demo.',
  },
  close: {
    title: 'Genie Close Animation for React Apps | Motion 27 Demo',
    description:
      'Close a React view with a Genie animation. The panel folds into its icon with a tighter bend on a fast swipe and iOS style springs. Try the live demo.',
  },
  expand: {
    title: 'Expanding Button Animation for React | Motion 27 Demo',
    description:
      'Expand a React button into a panel with Motion 27. The curved reveal uses interruptible springs and folds back to the original control. Try the live demo.',
  },
  switcher: {
    title: 'App Switcher Animation for React UI | Motion 27 Demo',
    description:
      'Build an iOS style app switcher in React. Motion 27 pulls the active window back to reveal recent apps with interruptible springs. Try the live demo.',
  },
  window: {
    title: 'Window Transition Animation for React | Motion 27 Demo',
    description:
      'Move a full-size React surface into an overview without changing content layout. Motion 27 window transitions use iOS style springs. Try the live demo.',
  },
  push: {
    title: 'Navigation Push Animation for React | Motion 27 Demo',
    description:
      'Slide a detail view over an existing React screen with Motion 27. The navigation push uses iOS style motion and interruptible springs. Try the live demo.',
  },
  folder: {
    title: 'Folder Expand Animation for React UI | Motion 27 Demo',
    description:
      'Open a React folder from a fixed center point with Motion 27. The collection expands over a softened background with iOS style motion. Try the live demo.',
  },
  unlock: {
    title: 'Unlock Cover Reveal Animation for React | Motion 27',
    description:
      'Lift a lock screen overlay in React to reveal content underneath. Motion 27 cover reveal uses iOS style springs and swipe gestures. Try the live demo.',
  },
  sheet: {
    title: 'Bottom Sheet Animation for React | Motion 27 Library',
    description:
      'Present an iOS style sheet in React. Motion 27 slides a panel from below, or brings it into focus on a wide surface, with springs. Try the live demo.',
  },
  popover: {
    title: 'Popover Reveal Animation for React UI | Motion 27 Demo',
    description:
      'Reveal a compact anchored popover in React. Motion 27 uses iOS style springs so the panel can open, reverse and settle in place. Try the live demo.',
  },
  menu: {
    title: 'Context Menu Animation for React | Motion 27 Library',
    description:
      'Open a React context menu at a stable anchor with a soft focus transition. Motion 27 menus use iOS style springs and keyboard support. Try the live demo.',
  },
  alert: {
    title: 'Alert Dialog Animation for React | Motion 27 Library',
    description:
      'Present a centered React confirmation with gentle overshoot. Motion 27 alerts use iOS style springs and a native modal focus trap. Try the live demo.',
  },
  notification: {
    title: 'Notification Banner Animation for React | Motion 27',
    description:
      'Slide a React notification into view from the upper edge. Motion 27 banners use iOS style springs and interruptible motion timing. Try the live demo.',
  },
  control: {
    title: 'Control Center Animation for React UI | Motion 27 Demo',
    description:
      'Reveal quick controls from the trailing corner in React. Motion 27 Control Center motion uses iOS style springs and drag gestures. Try the live demo.',
  },
  siri: {
    title: 'Liquid Glass Drop Animation for React | Motion 27 Demo',
    description:
      'Animate a liquid glass drop in React. Motion 27 stretches a neck from the top edge, then separates a lens for assistant-style replies. Try the live demo.',
  },
  search: {
    title: 'Spotlight Search Animation for React | Motion 27 Demo',
    description:
      'Reveal search from the top edge in React. Motion 27 Spotlight motion keeps the field and results at their final size with springs. Try the live demo.',
  },
  island: {
    title: 'Expandable Capsule Animation for React | Motion 27',
    description:
      'Expand a compact activity into a larger React control surface. Motion 27 capsule motion uses iOS style springs and live playback. Try the live demo.',
  },
  keyboard: {
    title: 'Input Panel Slide Animation for React | Motion 27 Demo',
    description:
      'Bring a React accessory panel up from the bottom edge. Motion 27 keyboard motion uses iOS style springs and swipe to dismiss. Try the live demo.',
  },
  switch: {
    title: 'Toggle Switch Spring Animation for React | Motion 27',
    description:
      'Spring a React switch thumb across a fixed track. Motion 27 toggles use iOS style motion with interruptible springs and damping. Try the live demo.',
  },
  dock: {
    title: 'Dock Reveal Animation for React Motion | Motion 27',
    description:
      'Slide a floating React action bar up from the lower edge. Motion 27 Dock springs follow recorded phone transitions and gestures. Try the live demo.',
  },
  menuBar: {
    title: 'Menu Bar Reveal Animation for React | Motion 27 UI',
    description:
      'Reveal a row of React commands without shifting layout. Motion 27 menu bar motion uses iOS style springs from the top right. Try the live demo.',
  },
  press: {
    title: 'Press Feedback Spring Animation for React | Motion 27',
    description:
      'Compress a React control on contact and spring back on release. Motion 27 press feedback uses iOS style motion and short springs. Try the live demo.',
  },
  tab: {
    title: 'Tab Indicator Spring Animation for React | Motion 27',
    description:
      'Move a selected-state marker across a stable React tab row. Motion 27 tab motion uses iOS style springs without shifting layout. Try the live demo.',
  },
  drawer: {
    title: 'Drawer Slide Animation for React | Motion 27 Library',
    description:
      'Bring a side panel into view with an interruptible React spring. Motion 27 drawers use iOS style motion and horizontal gestures. Try the live demo.',
  },
  toast: {
    title: 'Toast Banner Animation for React | Motion 27 Library',
    description:
      'Reveal a temporary React message from the bottom edge. Motion 27 toasts use iOS style springs and can reverse before they settle. Try the live demo.',
  },
  disclosure: {
    title: 'Disclosure Reveal Animation for React | Motion 27 UI',
    description:
      'Reveal React content with a clipping mask inside reserved layout space. Motion 27 disclosure motion uses iOS style springs. Try the live demo.',
  },
  swipeAction: {
    title: 'Swipe Actions Animation for React | Motion 27 Library',
    description:
      'Pull a React row sideways to reveal its action without shifting the list. Motion 27 swipe actions use iOS style springs. Try the live demo. Open the playground.',
  },
}

const glassCopy: Record<GlassId, { title: string; description: string }> = {
  tabs: {
    title: 'Liquid Glass Tab Bar for React Apps | Motion 27 Demo',
    description:
      'Add a liquid glass React tab bar. A floating lens follows the finger from one tab to the next, with spring return past either end. Try the live demo.',
  },
  volume: {
    title: 'Liquid Glass Volume Slider for React | Motion 27 Demo',
    description:
      'Use a liquid glass React volume slider with sixteen steps and mute. Drag the bar, use arrow keys, or restore the previous level. Try the live demo.',
  },
  levels: {
    title: 'Liquid Glass Slider Control for React | Motion 27 Demo',
    description:
      'Try a liquid glass React slider whose thumb lifts off the track and refracts content underneath. Brightness and volume examples included. Try the live demo.',
  },
  parts: {
    title: 'Liquid Glass Segmented Control for React | Motion 27',
    description:
      'Add a liquid glass React segmented control. A shared selection glides between choices while the lens can be dragged across options. Try the live demo.',
  },
  toggle: {
    title: 'Liquid Glass Switch Control for React | Motion 27 Demo',
    description:
      'Use a liquid glass React switch. A spring returns the thumb to the nearest end of the track after a slow drag or a tap. Try the live demo. Open the playground.',
  },
  tools: {
    title: 'Liquid Glass Toolbar for React Apps | Motion 27 UI',
    description:
      'Build a liquid glass React toolbar. A highlight moves between actions on a single surface for favorite, play and details controls. Try the live demo.',
  },
  morph: {
    title: 'Liquid Glass Morph Buttons for React | Motion 27 Demo',
    description:
      'Merge liquid glass React buttons as the distance between them shrinks. Tap to spread the group, then collapse it with Motion 27. Try the live demo.',
  },
  picker: {
    title: 'Liquid Glass Color Picker for React | Motion 27 UI',
    description:
      'Pick hue and saturation with a liquid glass React color picker. Move the lens on the wheel, or tab between hue and saturation. Try the live demo.',
  },
  pages: {
    title: 'Liquid Glass Page Control for React | Motion 27 UI',
    description:
      'Track the active photo with a liquid glass React page control. Click or drag across the dots to switch images in the preview. Try the live demo.',
  },
  search: {
    title: 'Liquid Glass Search Field for React | Motion 27 UI',
    description:
      'Open a compact liquid glass React search field from a magnifier button. Filter places, then press Escape to clear and collapse. Try the live demo.',
  },
  composer: {
    title: 'Liquid Glass Message Composer for React | Motion 27',
    description:
      'Pair a liquid glass React message field with a notice on the same material. Type a caption, press Enter, and undo from the preview. Try the live demo.',
  },
  menu: {
    title: 'Liquid Glass Menu Component for React | Motion 27 Demo',
    description:
      'Anchor photo actions in a liquid glass React menu. Open the panel, move with arrows, or type the first letter of an action. Try the live demo.',
  },
  context: {
    title: 'Liquid Glass Context Menu for React | Motion 27 UI',
    description:
      'Open a liquid glass React context menu at the touch location. Right-click or hold, choose an action, or press Escape to dismiss. Try the live demo.',
  },
  select: {
    title: 'Liquid Glass Select Menu for React Apps | Motion 27',
    description:
      'Keep the current choice visible with a liquid glass React select. Choose a wallpaper, or use the arrow keys and Enter. Try the live demo. Open the playground.',
  },
  popover: {
    title: 'Liquid Glass Popover Panel for React | Motion 27 Demo',
    description:
      'Hold React controls in a liquid glass popover without blocking the rest of the page. Open Adjust, change exposure, then dismiss. Try the live demo.',
  },
  dialog: {
    title: 'Liquid Glass Dialog Component for React | Motion 27',
    description:
      'Present a focused confirmation over the current scene with a liquid glass React dialog. Escape closes it and restores focus. Try the live demo.',
  },
  actions: {
    title: 'Liquid Glass Action Sheet for React | Motion 27 UI',
    description:
      'Present modal actions at the bottom edge with a liquid glass React action sheet. Choose a photo action or cancel to return. Try the live demo.',
  },
  materials: {
    title: 'Liquid Glass Materials Scene for React | Motion 27',
    description:
      'Compare frost, highlights and curved edges in one liquid glass React scene. Switch material and change the content beneath. Try the live demo.',
  },
}

function assertSeo(page: PageSeo) {
  if (page.title.length < 50 || page.title.length > 60)
    throw new Error(page.path + ' title length ' + page.title.length + ': ' + page.title)
  if (page.description.length < 140 || page.description.length > 160)
    throw new Error(
      page.path + ' description length ' + page.description.length + ': ' + page.description,
    )
}

export function seoFor(route: Route): PageSeo {
  if (route.kind === 'docs') return docs
  if (route.kind === 'studio') {
    const entry = libraryEntries.find((item) => item.id === route.id)!
    const copy = componentCopy[route.id]
    return { path: componentPath(route.id), h1: entry.title, ...copy }
  }
  if (route.kind === 'glass') {
    const entry = glassEntries.find(([id]) => id === route.id)!
    const copy = glassCopy[route.id]
    return { path: glassPath(route.id), h1: entry[1], ...copy }
  }
  return home
}

export function allPages(): PageSeo[] {
  const pages = [
    home,
    docs,
    ...libraryEntries.map((entry) => seoFor({ kind: 'studio', id: entry.id })),
    ...glassEntries.map(([id]) => seoFor({ kind: 'glass', id })),
  ]
  pages.forEach(assertSeo)
  return pages
}

export function canonicalUrl(route: Route) {
  const path = canonicalPath(route)
  return SITE_ORIGIN + (path === '/' ? '/' : path)
}

export function jsonLd(route: Route) {
  const page = seoFor(route)
  const url = canonicalUrl(route)
  const author = { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.url }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'Motion 27',
        url: SITE_ORIGIN + '/',
        description: home.description,
        author,
        publisher: author,
      },
      {
        '@type': 'SoftwareApplication',
        name: 'Motion 27',
        alternateName: PACKAGE_NAME,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Web',
        softwareVersion: PACKAGE_VERSION,
        url: SITE_ORIGIN + '/',
        downloadUrl: NPM_URL,
        codeRepository: GITHUB_URL,
        license: 'https://opensource.org/licenses/MIT',
        description: home.description,
        author,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@type': 'SoftwareSourceCode',
        name: PACKAGE_NAME,
        codeRepository: GITHUB_URL,
        programmingLanguage: ['TypeScript', 'JavaScript'],
        runtimePlatform: 'React',
        version: PACKAGE_VERSION,
        license: 'https://opensource.org/licenses/MIT',
        author,
        description:
          'iOS-inspired React animations with interactive Genie transitions, gestures and interruptible springs.',
      },
      {
        '@type': 'WebPage',
        name: page.title,
        url,
        description: page.description,
        isPartOf: { '@type': 'WebSite', url: SITE_ORIGIN + '/' },
        author,
      },
    ],
  }
}

export function headTags(route: Route) {
  const page = seoFor(route)
  const url = canonicalUrl(route)
  const tags = [
    `<title>${escapeHtml(page.title)}</title>`,
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta name="author" content="${AUTHOR.name}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Motion 27" />`,
    `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Motion 27 React animation library" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE}" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd(route))}</script>`,
  ]
  return tags.join('\n    ')
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function applyDocumentSeo(route: Route) {
  if (typeof document === 'undefined') return
  const page = seoFor(route)
  const url = canonicalUrl(route)
  document.title = page.title
  const set = (selector: string, attr: string, value: string) => {
    let node = document.head.querySelector(selector)
    if (!node) {
      node = document.createElement(selector.startsWith('link') ? 'link' : 'meta')
      document.head.appendChild(node)
    }
    node.setAttribute(attr, value)
  }
  set('meta[name="description"]', 'content', page.description)
  set('link[rel="canonical"]', 'href', url)
}
