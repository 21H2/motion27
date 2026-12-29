# Motion 27

Motion 27 brings iOS-inspired gestures and interruptible springs to React. Its 27 presets include curved Genie transitions, expanding buttons, search, sheets and glass surfaces. Version 0.7 adds 24 Liquid Glass components, including draggable lens controls. The package includes TypeScript declarations, compact and wide motion profiles and a motion audit in `docs/motion-audit.md`.

## Add to a React app

```sh
npm install @mushe/motion27
```

Use React and React DOM 18 or newer and an ESM-compatible build tool. Import the stylesheet once. For React Server Components, use the interactive exports inside a client component.

### Liquid Glass

Place the content and its controls inside the same `GlassScene`. Keep the image inside the scene so the renderer can sample it. Use one scene for related controls.

```tsx
import { useState } from 'react'
import { GlassScene, GlassTabBar, GlassSlider, GlassSurface } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Photos() {
  const [album, choose] = useState('Coast')
  const [level, setLevel] = useState(65)
  return (
    <GlassScene material="regular" appearance="auto" specular
      style={{ display: 'grid', placeItems: 'center', minHeight: 360 }}>
      <img src={'/' + album + '.jpg'} alt={album}
        style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover' }} />
      <GlassSurface floating style={{ width: 260, padding: 18 }}>
        Volume {level}%
        <GlassSlider label="Volume" value={level} onValueChange={setLevel} />
      </GlassSurface>
      <GlassTabBar label="Photos" value={album} onValueChange={choose}
        items={['Coast', 'Peaks', 'Forest'].map(label => ({ label, value: label }))} />
    </GlassScene>
  )
}
```

Use your own image paths. Drag the selection past an end of the bar to see the spring return. Set `material="clear"` for sharp detail, or adjust `tintAmount` from 0 to 1 on regular glass. Set `labelsInGlass={false}` on a tab bar to keep the text painted by the browser.

| Family | Components | Key props |
| --- | --- | --- |
| Surfaces | GlassScene, GlassSurface, GlassHighlight | material, appearance, radius, floating, tint, specular |
| Groups | GlassGroup, GlassMorph | expanded, gap, spacing, orientation. Use GlassButton children. |
| Controls | GlassButton, GlassSwitch, GlassSlider | checked and onCheckedChange for switches, value and onValueChange for sliders |
| Selection | GlassTabBar, GlassSegmented, GlassPageControl, GlassColorPicker | label, value, onValueChange. Use items with value, label, optional icon and disabled. The picker uses hue in degrees and saturation from 0 to 1. |
| Tools | GlassToolbar | GlassToolbarButton, GlassToolbarSeparator and GlassToolbarSpacer children |
| Lists | GlassMenu, GlassContextMenu, GlassSelect | label, trigger and items. Menus take actions with label, icon and onSelect. Select uses the same choices as the tab bar. |
| Panels | GlassDialog, GlassActionSheet, GlassPopover, GlassCallout | label, open, onOpenChange and trigger for interactive panels. Pass actions to modals. Callouts take a side and children. |
| Fields | GlassSearchField, GlassComposer, GlassNotice | expandable, onValueChange, onSend, action and onDismiss |

Use `defaultValue`, `defaultChecked` or `defaultOpen` for uncontrolled state. Fields accept refs to the native input. The context menu responds to right-click, long press and the keyboard menu key. Menu arrows and typeahead move focus. Escape dismisses panels. Dialogs and action sheets use the native modal focus trap.

The WebGL2 engine loads on demand in a worker. Serve the page over HTTP or HTTPS and allow blob workers in your site's worker policy if you enable this renderer. Use same-origin or CORS-enabled images. Scenes have a translucent CSS fallback while the renderer loads or when unavailable. You can request it explicitly with `renderer="css"`. CSS mode has no optical displacement. Direct file previews can use this fallback. Browser filters on the underlying content may differ from the pixels captured by the renderer. Native iOS frame pacing remains unverified. The bundled renderer's MIT notice is in `dist/THIRD-PARTY-NOTICES.txt`.

### Segmented volume slider

`GlassVolume` uses 16 equal steps from 0 to 1. It accepts `value` or `defaultValue`, `onValueChange`, `label`, `disabled`, and `name`. Press the speaker to mute or restore the previous level. Drag the track, use arrow keys or press Home and End. Connect the callback to your app’s audio. The component does not change the system volume.

```tsx
import { GlassVolume } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function PlayerVolume({ audio }: { audio: HTMLMediaElement }) {
  return <GlassVolume defaultValue={audio.volume} onValueChange={v => { audio.volume = v }} />
}
```

### Expand a button into a panel

```tsx
import { ExpandButton } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Details() {
  return (
    <ExpandButton trigger="Details" label="Project details">
      {({close}) => (
        <>
          <h2>Project details</h2>
          <button onClick={close}>Done</button>
        </>
      )}
    </ExpandButton>
  )
}
```

The trigger stays in the document flow. The panel opens in a native dialog with Escape, outside click and focus restoration. Use `contained` for a non-modal panel inside a positioned parent. Use `open` and `onOpenChange` for controlled state, `buttonProps` for the underlying button and `style` or `className` for the panel. Customize its fill and padding with `--m27-panel` and `--m27-padding`. This component clips a full-size layout. Use AppTransition below when the content itself should bend with the edges.

### Launch and return with a swipe

```tsx
import { useRef } from 'react'
import { AppTransition, useAppLauncher } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Launcher() {
  const source = useRef<HTMLButtonElement>(null)
  const app = useAppLauncher()
  return (
    <div
      {...app.bind}
      style={{
        position: 'relative',
        height: 600,
        maxWidth: 360,
        overflow: 'hidden',
        background: '#e7eee3',
      }}
    >
      <button
        ref={source}
        onClick={app.launch}
        style={{
          position: 'absolute',
          right: 24,
          bottom: 24,
          width: 64,
          height: 64,
          borderRadius: 15,
          background: 'white',
        }}
      >
        Notes
      </button>
      <AppTransition
        source={source}
        {...app.transition}
        icon={<span style={{ color: 'black' }}>Notes</span>}
        radius={32}
      >
        <div style={{ background: 'white', color: 'black', height: '100%', padding: 32 }}>
          <button onClick={app.close}>Close</button>
          <h1>Notes</h1>
          <div
            style={{ position: 'absolute', bottom: 0, width: '100%', height: 30, touchAction: 'none' }}
          >
            Swipe up to close
          </div>
        </div>
      </AppTransition>
    </div>
  )
}
```

By default, upward pulls start in the bottom third of the viewport. Set `startRegion: 1` on `useAppLauncher` or `useAppSwipe` to accept them anywhere. Dragging begins after 1.5 CSS pixels. A slow lift of 4–6 CSS pixels closes the panel, depending on its displayed height. A quick flick can close it after 3 pixels. Catching a launch lowers the distance by up to one pixel. Move back down before letting go to cancel.

Bind the pointer handlers to the full viewport so distances stay normalized. For scrollable content, restrict `touch-action: none` to a bottom handle. Keep the icon mounted and measurable, even when hidden. A positioned parent defines the viewport for the absolutely positioned layer. When you supply an icon, the library hides the source during the flight and restores its inline opacity on return. The default phone Dock profile applies to icons centered below 85% of a portrait viewport. Override that choice with the dock prop. By default the icon fills the moving outline. Use `iconFit="contain"` for an undistorted icon inside that outline. Default fixed layout uses a constant-size destination, and child state is retained while closed. Apply `keepMounted={false}` to unmount closed content. Set `--m27-icon-fill` for the exposed space around it. The transition reads the source and viewport corner radii during layout, falling back to the measured proportions. The radius and sourceRadius props override these defaults.

For the optional depth effect, supply home and wallpaper refs to separate absolutely positioned siblings filling the viewport. Keep the source inside home. The transition temporarily scales each layer from the center. Set backdrop={false} if the host handles blur and depth. The layer refs are optional. When manually scrubbing from an arbitrary position, set returning to true for the close path or false for launch. Ordinary playback selects the path automatically and retraces it on interruption.

### Widget transitions and glass docks (repository version)

For a shared widget transition, pass a function as the child of `AppTransition`. It receives an `AppMorphFrame` with the current visual width and height, the fixed layout width and height, and a 0–1 progress value calculated from the moving edges. The source hides during the transition. Use the same widget renderer in both places. See [Weather and Find My](demo/PhoneWidget.tsx).

`GlassDock` accepts a `wallpaper` ref to a centered, same-origin image with `object-fit: cover`. The dock samples the image on load and resize and caches the refracted backdrop while icons animate. A translucent CSS surface remains available if image readback is blocked. This component targets static wallpapers.

### Assistant and search

```tsx
import { useState } from 'react'
import { AssistantReveal, SearchReveal } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function CommandCenter() {
  const [mode, setMode] = useState<'idle' | 'voice' | 'search'>('idle')
  const [query, setQuery] = useState('')
  const [phase, setPhase] = useState<'listening' | 'thinking' | 'answer'>('listening')
  return (
    <div style={{ position: 'relative', height: 420, background: '#e7eee3' }}>
      <button
        onClick={() => {
          setMode('voice')
          setPhase('listening')
        }}
      >
        Assistant
      </button>
      <button onClick={() => setMode('search')}>Search</button>
      <button onClick={() => setPhase('answer')}>Show reply</button>
      <button onClick={() => setMode('idle')}>Dismiss</button>
      <AssistantReveal open={mode === 'voice'} device="ipad" phase={phase} originX={38} level={0.35}>
        Results are ready.
      </AssistantReveal>
      <SearchReveal
        open={mode === 'search'}
        device="ipad"
        value={query}
        onChange={setQuery}
        onDismiss={() => setMode('idle')}
      >
        {query ? 'Looking for ' + query : 'Suggested items'}
      </SearchReveal>
    </div>
  )
}
```

`GlassDrop` provides the liquid silhouette and lens as a standalone effect. Supply your own visual or voice indicator as children. `AssistantReveal` composes a compact activity, wide-profile drop and fixed-layout answer panel. `SearchReveal` keeps the input and results at their final dimensions and restores focus when dismissed. Pass `autoFocus={false}` when the host owns focus management.

The components are visual primitives. Voice state, query execution, result data and backend integration belong to the consuming application. The original `SiriOrb` and `Spotlight` exports now default to fixed-layout variants and accept `layout="measured"` for previous visual studies.

### Surface primitives

```tsx
import { MotionSurface } from '@mushe/motion27'

export function BottomSheet({ open }: { open: boolean }) {
  return (
    <div style={{ position: 'relative', height: 500, overflow: 'hidden' }}>
      <MotionSurface
        kind="sheet"
        open={open}
        device="iphone"
        style={{
          position: 'absolute',
          bottom: 0,
          width: '100%',
          height: 300,
          borderRadius: 30,
          background: '#fff',
        }}
      >
        Sheet content
      </MotionSurface>
    </div>
  )
}
```

The surface supplies paint-space motion styles and preserves the host's layout. It accepts standard div attributes, a forwarded ref, `origin` and `onRest`. Overlay presets make the content inert while closed. Persistent presets such as switcher and window keep the surface interactive at both endpoints. Use a wrapper for additional transforms.

### Modal and toggle

```tsx
import { useState } from 'react'
import { MotionDialog, MotionSwitch } from '@mushe/motion27'
import '@mushe/motion27/styles.css'

export function Preferences() {
  const [open, setOpen] = useState(false)
  const [enabled, setEnabled] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Preferences</button>
      <MotionDialog open={open} label="Preferences" onDismiss={() => setOpen(false)}>
        <MotionSwitch checked={enabled} onChange={setEnabled} aria-label="Notifications" />
        <button onClick={() => setOpen(false)}>Done</button>
      </MotionDialog>
    </>
  )
}
```

The dialog uses the native modal focus trap and retains it through the exit animation. Use a controlled `open` state. For non-modal overlays, `MotionSurface` can be paired with your own accessibility and dismissal logic.

### Gesture-driven panels

```tsx
import { MotionSurface, useMotionController } from '@mushe/motion27'

export function Drawer() {
  const motion = useMotionController<HTMLButtonElement>({
    preset: 'drawer',
    direction: 'right',
    distance: 200,
  })
  return (
    <div style={{ position: 'relative', height: 320, overflow: 'hidden' }}>
      <button
        {...motion.bind}
        style={{ touchAction: 'pan-y' }}
        onClick={() => {
          if (!motion.dragged.current) motion.toggle()
        }}
      >
        Menu
      </button>
      <MotionSurface
        {...motion.transition}
        kind="drawer"
        style={{ position: 'absolute', left: 0, top: 48, width: 240, height: 250, background: 'white' }}
      >
        <button onClick={motion.hide}>Close</button>
      </MotionSurface>
    </div>
  )
}
```

## API

| Export                                                        | Behavior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ExpandButton | Button and panel with a curved reveal. Takes trigger, label, children, edgePull, radius and spring options. |
| AppTransition                                                 | Supply a source element ref, open flag and children. Optional icon, home, wallpaper, scene, dock, returning, backdrop, sourceRadius, radius and destination rectangle in local CSS pixels. Set cornerLag (0–1.6) and motionBlur (0–3) to control displacement and blur. Both default to 1. Provide gesture and velocity when driving the animation manually. Children retain their state when closed by default. Set keepMounted={false} to unmount, or layout="measured" for legacy rendering. |
| AssistantReveal, SiriOrb                                      | Accept phase (listening, thinking or answer), level from 0 to 1, originX as a percentage and children as the answer.                                                                                                                                                                                                                                                                                                                                                                            |
| GlassDrop                                                     | Fixed-size glass drop. Accepts size, originX, foreground children and optional reflection content sized to the lens.                                                                                                                                                                                                                                                                                                                                                                            |
| SearchReveal, Spotlight                                       | Controlled value, onChange, onDismiss, optional onVoice, onSubmit, keyboard, originX, placeholder and suggestion children. Focuses input on open.                                                                                                                                                                                                                                                                                                                                               |
| MotionDialog                                                  | Native accessible dialog with alert or sheet spring, controlled open, accessible label and onDismiss.                                                                                                                                                                                                                                                                                                                                                                                           |
| MotionSwitch                                                  | Controlled checked/onChange button with spring-driven thumb and keyboard semantics.                                                                                                                                                                                                                                                                                                                                                                                                             |
| useMotionController                                           | Shares a scalar spring between a surface and pointer gestures. Exposes show, hide, toggle, seek, animate, bind and transition.                                                                                                                                                                                                                                                                                                                                                                  |
| MotionSurface                                                 | Choose kind from switcher, folder, island, control, notification, sheet, popover, push, menu, alert, keyboard, switch, dock, window, menuBar, unlock, press, drawer, tab, toast, disclosure or swipeAction.                                                                                                                                                                                                                                                                                      |
| useAppLauncher                                                | Exposes open, launch, close, bind, dragged and transition. Accepts initialOpen and spring options. Spread transition on AppTransition.                                                                                                                                                                                                                                                                                                                                                          |
| useAppSwipe                                                   | Connect an external clock using enabled, progress, onProgress and onRelease. Use gesture, bind, dragged and restart from the result.                                                                                                                                                                                                                                                                                                                                                            |
| swipeSample, releaseSwipe, flightTime, swipeGeometry          | Sample a drag in viewport fractions and fractions per second, select a destination and compute the motion following release.                                                                                                                                                                                                                                                                                                                                                                    |
| cornerFlight, warpField, warpOutline                          | Compute level edge positions, normalized texture displacement and the corresponding clip path.                                                                                                                                                                                                                                                                                                                                                                                                  |
| useMotionState                                                | Similar to useMotion, returns position and velocity and accepts an optional fourth argument for release velocity.                                                                                                                                                                                                                                                                                                                                                                               |
| useDragTransition                                             | Spread bind on the drag handle. Supply progress, distance, direction, onProgress and onRelease. onRelease receives the selected endpoint and signed velocity in progress units per second. Optional threshold and onCancel. Use dragged.current to suppress a subsequent click. Set touch-action on the handle.                                                                                                                                                                                 |
| useMotion(target, options, controlled)                        | Returns a numeric position. A new target preserves the ongoing spring velocity. Supply controlled for direct manipulation and remove it to resume.                                                                                                                                                                                                                                                                                                                                              |
| useTransitionProgress(preset, props)                          | Selects a spring by name and device, then tracks the open flag.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| sampleSpring(ms, config, initial, target)                     | Pure calculation returning position and velocity. Defaults to a unit step from rest.                                                                                                                                                                                                                                                                                                                                                                                                            |
| springFor(name, device, opening), presets, settleTime(config) | Read settings, including the iPad search override, and estimate time to settle.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| appGeometry(source, destination, progress, opening, dock)     | Compute the window bounds, legacy transform, icon handoff and taper. Progress 1 means fully open.                                                                                                                                                                                                                                                                                                                                                                                               |
| isDockSource(source, destination)                             | Test the portrait Dock heuristic.                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| appBackdrop(progress, opening, dock, width)                   | Get blur, dimming and the two background scales. Width defaults to 390 CSS pixels.                                                                                                                                                                                                                                                                                                                                                                                                              |
| dropGeometry(progress)                                        | Get the iPad silhouette path and lens measurements.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| surfaceStyle(kind, progress, device)                          | Compute CSS properties directly without managing a spring.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| useReducedMotion()                                            | Reads the browser's motion preference and subscribes to changes.                                                                                                                                                                                                                                                                                                                                                                                                                                |

All components accept open and optional device (iphone or ipad), response in milliseconds, damping from 0.01 to 1, speed, reducedMotion and progress. Speed 1 is normal. Speed 0 pauses the spring. A supplied progress overrides the spring. The usual range is 0–1, with slight overshoot supported. The first render uses the requested endpoint. For an entry, mount closed before changing open to true.

## Run the playground from source

The playground and test suites live in the source project. From that project you can run the development server or open `playground-dist/index.html` after building.

```sh
npm ci
npm run dev
```

Browse the component gallery or press `/` to search. Click a card title to open its playground. On the homepage, tap an app or widget inside the iPhone mockup to start a Genie transition. Swipe up a few pixels anywhere on the app, even during launch, or press a dock icon and drag up in one gesture. Tap another icon while the first app is closing to open it immediately. Tap the returning icon to reverse its flight. Use the speed buttons to inspect the motion, or press Escape to close an app. The Music icon opens a player that generates three short loops locally and starts only when you press Play. The volume controls in the header, player and Volume slider card share the same level. They leave system volume unchanged.

Glass previews start with no background. Choose a scene below the component to inspect refraction, or select None to return to the plain view. App and status icons in the demo come from [Apps by Apple](https://www.apple.com/apps/) and the [iPhone User Guide](https://support.apple.com/guide/iphone/learn-the-meaning-of-iphone-status-icons-iphef7bb57dc/ios). These assets belong to Apple and are excluded from the npm library.

In the playground at `/?playground=launch`, choose Compact or Wide, then play, reverse or scrub the timeline. Try archiving a message in Mail, changing notification settings, deleting and restoring a photo, or pulling down Control Center. These iOS-style examples use local sample content. They do not send messages, play audio or change device settings. The inspector lets you adjust springs, edge pull, assistant phase and reduced motion. View code generates a working integration example using the selected profile and spring.

In **Genie open**, click a project icon and drag upward from the lower edge before the panel settles. Try 0.25× playback to see the far edge lead. Choose Top to mirror the pull or Genie close to start with an open project. Each of the three icons has its own origin. The **Button expand** example opens a size picker and downloads a locally generated PNG. Search and the assistant accept top-edge pulls. Input panels and sheets accept upward pulls, and swipe actions follow horizontal dragging.

All animated layout boxes retain their destination dimensions. Scaling, translation, clipping, opacity and optical displacement change what is painted, while descendants retain their layout and state. Changing the selected responsive profile can change the preview's dimensions.

The original device study is available at `/reference-studio.html` while running the development server. Its measured renderer supports reviewing legacy comparisons.

## Build and verification

```sh
npm run build
npm test
npx playwright install chromium
npm run test:browser
npm run test:library
npm run test:examples
npm run test:glass
npm run test:site
npm run profile
npm pack
```

Set CHROMIUM_PATH to an installed compatible Chromium executable to reuse it. The browser suite opens a temporary local Vite server. The build produces the typed ESM package in dist and a standalone HTML playground. The demo dependencies, fonts, icon artwork and browser test tools are excluded from the npm archive.

The library build runs `npm run calibrate` on the normalized measurements. Check the generated coefficients with `npm run calibrate -- --check`. Only the coefficients ship. The recording, measurements and fitting code stay outside the npm archive.

After a build, `npm run profile` runs seven interrupted shared-element launches in headless Chromium at 2× pixel density. It reports compositor draw intervals for the first 490 ms of each replay, including the 95th percentile and gaps over 25 ms. It reports first draw latency separately. Performance varies with system load and display hardware.

## Limits

The library implements independent UI motion inspired by the audited phone and tablet transition behavior. The current set includes 27 reusable presets. Native compositing and additional device-specific behaviors require validation. It is unaffiliated with Apple. The audit identifies which sequences were sampled. Timings and geometry vary by device, app state and gesture. The demo does not emulate full apps or the OS. Browsers differ in their support for displacement maps and backdrop filters. Verify the result on the devices you ship to.

The website layout is adapted from [Motion Primitives](https://github.com/ibelick/motion-primitives) by ibelick under the MIT license. Its notice is retained in the demo source and built website. Motion 27 supplies the preview components and motion engine.
