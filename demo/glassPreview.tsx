import { useEffect, useState, type ReactNode } from 'react'
import {
  Layers,
  SlidersHorizontal,
  Sun,
  Volume2,
  Heart,
  BookOpen,
  House,
  Compass,
  MapPin,
  Search,
  Plus,
  Ellipsis,
  Palette,
  MessageCircle,
  Columns3,
  PanelTop,
  ToggleRight,
  Blend,
  SquareMousePointer,
  GalleryHorizontal,
  MousePointer2,
  SquareStack,
  TextCursorInput,
  Minus,
  X,
  ArrowUpRight,
  ListFilter,
  Play,
  Pause,
} from 'lucide-react'
import {
  GlassVolume,
  GlassScene,
  GlassSurface,
  GlassTabBar,
  GlassSegmented,
  GlassSlider,
  GlassSwitch,
  GlassPageControl,
  GlassButton,
  GlassMorph,
  GlassGroup,
  GlassColorPicker,
  GlassToolbar,
  GlassToolbarButton,
  GlassToolbarSeparator,
  GlassSearchField,
  GlassComposer,
  GlassNotice,
  GlassDialog,
  GlassActionSheet,
  GlassMenu,
  GlassContextMenu,
  GlassSelect,
  GlassPopover,
  GlassCallout,
  type GlassMaterial,
  type GlassAction,
} from '../src'
import { cover, works } from './landscape'
import '../src/glass.css'
import './glassPreview.css'

export const glassEntries = [
  [
    'tabs',
    'Glass tab bar',
    Columns3,
    'A floating lens follows your finger from one tab to the next.',
    'Drag past either end of the bar and let go. Try the arrow keys.',
  ],
  [
    'volume',
    'Volume slider',
    Volume2,
    'A compact volume control with sixteen steps and a mute button.',
    'Drag across the bar or use the arrow keys. Click the speaker to mute and restore the previous level.',
  ],
  [
    'levels',
    'Glass slider',
    SlidersHorizontal,
    'A rounded thumb lifts off the track and refracts what passes underneath.',
    'Drag the brightness and volume controls. Choose a photo below to see brightness change.',
  ],
  [
    'parts',
    'Glass segmented',
    PanelTop,
    'A shared selection glides between choices.',
    'Drag the lens or tap a segment to change the landscape.',
  ],
  [
    'toggle',
    'Glass switch',
    ToggleRight,
    'A spring returns the thumb to the nearest end of its track.',
    'Try a slow drag. Choose a photo below to try Monochrome.',
  ],
  [
    'tools',
    'Glass toolbar',
    SquareMousePointer,
    'A highlight moves between the actions on a single surface.',
    'Favorite the image, play the slideshow or open the image details.',
  ],
  [
    'morph',
    'Glass morph',
    Blend,
    'Separate buttons merge as the distance between them shrinks.',
    'Tap the plus to spread the group. Tap again to collapse it.',
  ],
  [
    'picker',
    'Glass color picker',
    Palette,
    'Pick the hue and saturation of a tint by moving the lens.',
    'Drag the wheel. Keyboard users can tab between hue and saturation.',
  ],
  [
    'pages',
    'Glass page control',
    GalleryHorizontal,
    'A compact set of dots tracks the active photo.',
    'Click or drag across the dots to switch photos.',
  ],
  [
    'search',
    'Glass search field',
    Search,
    'A compact search button reveals a text field.',
    'Open the magnifier and filter places. Escape clears the query and collapses the field.',
  ],
  [
    'composer',
    'Glass composer',
    TextCursorInput,
    'A message field and a notice share the same glass material.',
    'Type a caption and press Enter. Undo removes it from this preview.',
  ],
  [
    'menu',
    'Glass menu',
    Ellipsis,
    'A floating panel anchors photo actions to the trigger.',
    'Open the actions and use the arrows or type the first letter of an action.',
  ],
  [
    'context',
    'Glass context menu',
    MousePointer2,
    'A contextual menu opens at the touch location.',
    'Right-click or hold the photo label. Choose an action or press Escape.',
  ],
  [
    'select',
    'Glass select',
    ListFilter,
    'A list of options keeps the current choice visible.',
    'Choose a wallpaper or use the arrow keys and Enter.',
  ],
  [
    'popover',
    'Glass popover',
    MessageCircle,
    'A small panel holds controls without blocking the rest of the page.',
    'Open Adjust, change exposure and click outside to dismiss.',
  ],
  [
    'dialog',
    'Glass dialog',
    SquareStack,
    'A focused confirmation appears over the current scene.',
    'Open the dialog. Try Escape and check that focus returns to the button.',
  ],
  [
    'actions',
    'Glass action sheet',
    Layers,
    'A modal sheet presents actions at the bottom edge.',
    'Choose a photo action or cancel to return.',
  ],
  [
    'materials',
    'Glass materials',
    Sun,
    'Frost, highlights and curved edges share a single scene.',
    'Switch the material and change the scene beneath the surface.',
  ],
] as const
export type GlassId = (typeof glassEntries)[number][0]
export type GlassSettings = {
  material: GlassMaterial
  appearance: 'light' | 'dark' | 'auto'
  tint: number
  specular: boolean
  photo: number
}
export const initialGlass: GlassSettings = {
  material: 'regular',
  appearance: 'auto',
  tint: 0.48,
  specular: true,
  photo: 0,
}
export function GlassInspector({
  settings,
  change,
}: {
  settings: GlassSettings
  change: (s: GlassSettings) => void
}) {
  const { material, tint, appearance, specular } = settings
  return (
    <>
      <section>
        <h3>Material</h3>
        <div className="phases">
          {(['regular', 'clear'] as const).map((m) => (
            <button
              key={m}
              aria-pressed={material === m}
              className={material === m ? 'selected' : ''}
              onClick={() => change({ ...settings, material: m })}
            >
              {m}
            </button>
          ))}
        </div>
        {material === 'regular' && (
          <label className="slider">
            <span>
              Frost<output>{Math.round(tint * 100)}%</output>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={tint}
              aria-label="Frost"
              onChange={(e) => change({ ...settings, tint: +e.target.value })}
              style={{ backgroundSize: tint * 100 + '% 100%' }}
            />
          </label>
        )}
      </section>
      <section>
        <h3>Appearance</h3>
        <div className="phases">
          {(['auto', 'light', 'dark'] as const).map((a) => (
            <button
              key={a}
              aria-pressed={appearance === a}
              className={appearance === a ? 'selected' : ''}
              onClick={() => change({ ...settings, appearance: a })}
            >
              {a}
            </button>
          ))}
        </div>
      </section>
      <section className="motion">
        <span>Follow light</span>
        <button
          role="switch"
          aria-label="Follow light"
          aria-checked={specular}
          onClick={() => change({ ...settings, specular: !specular })}
        >
          <i />
        </button>
      </section>
    </>
  )
}
const places = ['Lake Tahoe', 'Yosemite', 'Big Sur']
const pictures = works.map((label, i) => ({ label, value: String(i) }))
const tabs = [House, Compass, Heart, BookOpen].map((Icon, i) => ({
  label: ['Home', 'Explore', 'Favorites', 'Journal'][i],
  value: String(i),
  icon: <Icon size={23} strokeWidth={2.2} />,
}))
export function GlassPreview({
  id,
  settings,
  change,
  compact,
  thumbnail = false,
  hud,
  reduced,
}: {
  id: GlassId
  settings: GlassSettings
  change: (v: GlassSettings) => void
  compact: boolean
  thumbnail?: boolean
  hud?: { value: number; onValueChange: (level: number) => void }
  reduced: boolean
}) {
  const { photo, material, tint, appearance, specular } = settings
  const [wallpaper, setWallpaper] = useState(false)
  const plain = thumbnail || !wallpaper
  const [tab, setTab] = useState('0'),
    [level, setLevel] = useState(78),
    [volume, setVolume] = useState(38),
    [fav, like] = useState(false),
    [showTitle, caption] = useState(true),
    [mono, setMono] = useState(false),
    [spread, spreadTo] = useState(true),
    [playing, play] = useState(false),
    [info, detail] = useState(false),
    [notice, notify] = useState(''),
    [query, search] = useState(''),
    [color, pick] = useState({ hue: 326, saturation: 0.72 })
  const choose = (next: number) => {
    change({ ...settings, photo: next })
    if (plain && ['tools', 'morph', 'materials'].includes(id)) notify(works[next])
  }
  const next = () => choose((photo + 1) % 3)
  const heart = <Heart fill={fav ? 'currentColor' : 'none'} size={22} />
  const favorite = () => {
    like(!fav)
    notify(fav ? 'Removed from Favorites' : 'Added to Favorites')
  }
  const actions: GlassAction[] = [
    { label: fav ? 'Unfavorite' : 'Favorite', icon: heart, onSelect: favorite },
    { label: 'Next photo', icon: <ArrowUpRight size={20} />, onSelect: next },
    {
      label: showTitle ? 'Hide title' : 'Show title',
      icon: <Minus size={20} />,
      onSelect: () => {
        caption(!showTitle)
        if (plain) notify(showTitle ? 'Title hidden' : title)
      },
    },
  ]
  const exposure = (
    <div className="g27-level">
      <Sun size={21} />
      <GlassSlider label="Brightness" value={level} onValueChange={setLevel} />
    </div>
  )
  const fieldStyle = { width: 'min(315px, 86cqw)' }
  const shade = 'hsl(' + color.hue + ' ' + 100 * color.saturation + '% 55% / 0.52)'
  const title = id === 'tabs' && tab === '3' ? 'Field notes' : works[photo]
  const onTabs = (v: string) => {
    setTab(v)
    choose(+v % 3)
  }
  let control: ReactNode
  switch (id) {
    case 'tabs':
      control = (
        <GlassTabBar
          label="Photo library"
          items={tabs}
          value={tab}
          onValueChange={onTabs}
          style={{ width: 'min(364px,92cqw)' }}
        />
      )
      break
    case 'volume':
      control = <GlassVolume {...hud} />
      break
    case 'levels':
      control = (
        <GlassSurface style={fieldStyle} className="g27-card">
          {exposure}
          <div className="g27-level">
            <Volume2 size={21} />
            <GlassSlider label="Volume" step={10} ticks value={volume} onValueChange={setVolume} />
          </div>
        </GlassSurface>
      )
      break
    case 'parts':
      control = (
        <GlassSegmented
          label="Landscape"
          items={pictures}
          value={String(photo)}
          onValueChange={(v) => choose(+v)}
          style={{ width: 'min(350px,92cqw)' }}
        />
      )
      break
    case 'toggle':
      control = (
        <GlassSurface className="g27-card" style={fieldStyle}>
          <div className="g27-level">
            Show title
            <GlassSwitch label="Show title" checked={showTitle} onCheckedChange={caption} />
          </div>
          <div className="g27-level">
            Monochrome
            <GlassSwitch
              label="Monochrome"
              checked={mono}
              onCheckedChange={(v) => {
                setMono(v)
                if (v) setWallpaper(true)
              }}
            />
          </div>
        </GlassSurface>
      )
      break
    case 'pages':
      control = <GlassPageControl count={3} value={photo} onValueChange={choose} />
      break
    case 'tools':
      control = (
        <div className="g27-stack">
          {info && <GlassCallout side="bottom">{places[photo]} · 1,280 × 720</GlassCallout>}
          <GlassToolbar aria-label="Photo tools">
            <GlassToolbarButton aria-label="Favorite" aria-pressed={fav} onClick={favorite}>
              {heart}
            </GlassToolbarButton>
            <GlassToolbarButton
              aria-label="Photo details"
              aria-pressed={info}
              onClick={() => detail(!info)}
            >
              <MapPin size={22} />
            </GlassToolbarButton>
            <GlassToolbarSeparator />
            <GlassToolbarButton aria-label="Next photo" onClick={next}>
              <ArrowUpRight size={22} />
            </GlassToolbarButton>
            <GlassToolbarButton
              aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
              onClick={() => play(!playing)}
            >
              {playing ? <Pause size={21} /> : <Play size={21} />}
            </GlassToolbarButton>
          </GlassToolbar>
        </div>
      )
      break
    case 'morph':
      control = (
        <GlassMorph expanded={spread}>
          <GlassButton
            aria-label={spread ? 'Collapse actions' : 'Expand actions'}
            onClick={() => spreadTo(!spread)}
          >
            {spread ? <X /> : <Plus />}
          </GlassButton>
          <GlassButton aria-label="Favorite" onClick={favorite}>
            {heart}
          </GlassButton>
          <GlassButton aria-label="Next photo" onClick={next}>
            <ArrowUpRight />
          </GlassButton>
          <GlassButton aria-label="Photo location" onClick={() => notify(places[photo])}>
            <MapPin />
          </GlassButton>
        </GlassMorph>
      )
      break
    case 'picker':
      control = (
        <GlassSurface className="g27-card g27-tint" tint={shade}>
          <GlassColorPicker value={color} onValueChange={pick} />
          <span>
            {Math.round(color.hue)}° · {Math.round(color.saturation * 100)}% saturation
          </span>
        </GlassSurface>
      )
      break
    case 'search':
      control = (
        <div className="g27-stack" style={fieldStyle}>
          <GlassSearchField label="Search places" expandable value={query} onValueChange={search} />
          {query && (
            <GlassSurface className="g27-card" style={{ width: '100%' }}>
              {places.some((name) => name.toLowerCase().includes(query.toLowerCase()))
                ? places.map(
                    (name, i) =>
                      name.toLowerCase().includes(query.toLowerCase()) && (
                        <button
                          type="button"
                          key={name}
                          onClick={() => {
                            choose(i)
                            search('')
                          }}
                        >
                          <MapPin size={18} />
                          {name}
                        </button>
                      ),
                  )
                : 'No places found'}
            </GlassSurface>
          )}
        </div>
      )
      break
    case 'composer':
      control = (
        <div style={fieldStyle}>
          <GlassComposer label="Add a caption" onSend={notify} />
        </div>
      )
      break
    case 'menu':
      control = (
        <GlassMenu
          trigger={
            <>
              <Ellipsis /> More
            </>
          }
          label="Photo actions"
          items={actions}
        />
      )
      break
    case 'context':
      control = (
        <GlassContextMenu
          label="Photo options"
          trigger={
            <>
              <MapPin size={19} />
              {places[photo]}
            </>
          }
          items={actions}
        />
      )
      break
    case 'select':
      control = (
        <GlassSelect
          label="Choose wallpaper"
          items={pictures}
          value={String(photo)}
          onValueChange={(v) => choose(+v)}
        />
      )
      break
    case 'popover':
      control = (
        <GlassPopover
          label="Adjust"
          trigger={
            <>
              <SlidersHorizontal size={19} />
              Adjust
            </>
          }
        >
          <b>Exposure</b>
          {exposure}
        </GlassPopover>
      )
      break
    case 'dialog':
      control = (
        <GlassDialog
          label="Save wallpaper?"
          trigger="Save wallpaper"
          actions={[
            { label: 'Cancel' },
            { label: 'Save', onSelect: () => notify('Saved to this preview') },
          ]}
        >
          Keep {title} in your collection.
        </GlassDialog>
      )
      break
    case 'actions':
      control = (
        <GlassActionSheet
          label="Photo options"
          trigger="Photo options"
          actions={[...actions, { label: 'Cancel' }]}
        />
      )
      break
    case 'materials':
      control = (
        <div className="g27-stack">
          <GlassSurface floating className="g27-card g27-detail" style={fieldStyle}>
            <MapPin size={24} />
            <div>
              <b>{places[photo]}</b>
              <small>California · United States</small>
            </div>
          </GlassSurface>
          <GlassGroup>
            <GlassButton aria-label="Favorite" onClick={favorite}>
              {heart}
            </GlassButton>
            <GlassButton onClick={next}>Next photo</GlassButton>
          </GlassGroup>
        </div>
      )
      break
  }
  useEffect(() => {
    if (!playing) return
    const t = setTimeout(next, 1900)
    return () => clearTimeout(t)
  }, [playing, settings])
  return (
    <>
      <GlassScene
        renderer={thumbnail ? 'css' : 'auto'}
        className={'g27-demo ' + (compact ? 'small' : '')}
        data-plain={plain || undefined}
        {...{ material, specular }}
        appearance={plain && appearance === 'auto' ? 'light' : appearance}
        reducedMotion={reduced}
        tintAmount={tint}
      >
        {!plain && (
          <>
            <img
              className="g27-bg"
              src={cover(photo)}
              alt=""
              draggable={false}
              style={{ filter: 'grayscale(' + (mono ? 1 : 0) + ')' }}
            />
            <div className="g27-shade" style={{ opacity: 1 - level / 100 }} />
          </>
        )}
        {showTitle && !thumbnail && (!plain || id === 'toggle') && (
          <div className="g27-title">
            <small>{places[photo]}</small>
            <strong>{title}</strong>
          </div>
        )}
        <div className="g27-controls" data-example={id} data-plain={plain || undefined}>
          {control}
        </div>
        {notice && (
          <GlassNotice
            className="g27-message"
            onDismiss={() => notify('')}
            action={id === 'composer' ? { label: 'Undo', onClick: () => notify('') } : undefined}
          >
            {notice}
          </GlassNotice>
        )}
      </GlassScene>
      {!thumbnail && (
        <div className="g27-backdrops" role="group" aria-label="Preview background">
          <button aria-label="No background" aria-pressed={plain} onClick={() => setWallpaper(false)}>
            None
          </button>
          {works.map((name, i) => (
            <button
              key={name}
              aria-label={'Show ' + name}
              aria-pressed={!plain && photo === i}
              onClick={() => {
                setWallpaper(true)
                change({ ...settings, photo: i })
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

const recipes: Record<Exclude<GlassId, 'volume'>, string> = {
  tabs: '<GlassTabBar label="Pages" items={items} onValueChange={console.log} />',
  levels: '<GlassSlider label="Volume" defaultValue={34} onValueChange={console.log} />',
  parts: '<GlassSegmented label="Albums" items={items} />',
  toggle: '<GlassSwitch label="Show title" defaultChecked onCheckedChange={console.log} />',
  tools:
    '<GlassToolbar aria-label="Actions"><GlassToolbarButton onClick={() => console.log("Done")}>Done</GlassToolbarButton><GlassToolbarSeparator/><GlassToolbarButton>Cancel</GlassToolbarButton></GlassToolbar>',
  morph:
    '<GlassMorph expanded={expanded}><GlassButton onClick={() => setExpanded(!expanded)}>More</GlassButton><GlassButton>Save</GlassButton><GlassButton>Share</GlassButton></GlassMorph>',
  picker: '<GlassColorPicker label="Tint" onValueChange={console.log} />',
  pages: '<GlassPageControl count={5} defaultValue={1} onValueChange={console.log} />',
  search: '<GlassSearchField label="Find places" expandable onValueChange={console.log} />',
  composer:
    '<GlassComposer label="Add a caption" onSend={setText} />\n        {text && <GlassNotice onDismiss={() => setText("")}>{text}</GlassNotice>}',
  menu: '<GlassMenu label="More" items={actions} />',
  context: '<GlassContextMenu label="Photo" items={actions} />',
  select: '<GlassSelect name="album" label="Album" items={items} />',
  popover:
    '<GlassPopover label="Adjust"><GlassSlider label="Brightness" defaultValue={80} /></GlassPopover>',
  dialog:
    '<GlassDialog label="Save changes?" trigger="Save" actions={actions}>Keep this photo.</GlassDialog>',
  actions: '<GlassActionSheet label="Actions" actions={actions} />',
  materials: '<GlassSurface floating style={{padding: 24}}>Lake Tahoe</GlassSurface>',
}
export function glassSnippet(id: GlassId, settings: GlassSettings) {
  if (id === 'volume')
    return `import { GlassVolume } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Volume({ media }: { media: HTMLMediaElement }) {
  return (
    <GlassVolume
      defaultValue={media.volume}
      onValueChange={level => { media.volume = level }}
    />
  )
}`
  const jsx = recipes[id]
  const imports = [...new Set(jsx.match(/Glass[A-Za-z]+/g))].join(', ')
  const { appearance, material, tint, specular } = settings
  const lines = [
    id === 'morph' || id === 'composer' ? "import { useState } from 'react'" : '',
    'import { GlassScene, ' + imports + " } from '@mushe/motion27'",
    "import '@mushe/motion27/styles.css'",
    '',
    'export function GlassExample() {',
    jsx.includes('{items}')
      ? '  const items = ["Home", "Places", "Saved"].map(label => ({ label, value: label }))'
      : '',
    jsx.includes('{actions}')
      ? '  const actions = [{ label: "Cancel" }, { label: "Save", onSelect: () => console.log("Saved") }]'
      : '',
    id === 'morph' ? '  const [expanded, setExpanded] = useState(true)' : '',
    id === 'composer' ? '  const [text, setText] = useState("")' : '',
    '  return (',
    '    <GlassScene appearance="' + appearance + '" material="' + material + '"',
    '      tintAmount={' + tint + '} specular={' + specular + '}',
    '      style={{ height: 380, display: "grid", placeItems: "center" }}>',
    '      <div style={{ position: "relative", width: "min(90%, 320px)", textAlign: "center" }}>',
    '        ' + jsx,
    '      </div>',
    '    </GlassScene>',
    '  )',
    '}',
  ]
  return lines.filter(Boolean).join('\n')
}
