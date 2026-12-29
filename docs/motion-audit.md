# iOS 27 and iPadOS 27 motion audit

The original Motion 27 device study covers 20 transition families in 36 device configurations. The current playground uses 27 reusable component presets with compact and wide profiles. The reference study used a portrait phone and landscape tablet with original artwork and sample content. The observations below distinguish three kinds of evidence.

- **Sampled** means I inspected video frames. The recordings include editorial framing, so the measurements describe the clip. Times are approximate.
- **Documented** means Apple or a reviewer describes the behavior or gesture. The motion settings are my estimates.
- **Study** means a reusable visual approximation. It needs side-by-side verification on hardware.

All numerical spring settings are library choices. The recordings do not expose Apple's spring parameters. No physical device was instrumented. This is a scoped audit of recurring system patterns. App-specific animation, third-party content, hardware variants, and every intermediate OS build remain outside the verified scope.

## Short pulls and overlapping launches

The current gesture uses the displayed viewport height. A slow lift of 1.1% of that height, limited to 4–6 CSS pixels, dismisses a fully open app. The threshold falls by up to one pixel during launch. Velocity is projected over 125 ms with a three-pixel minimum lift. These are interaction choices. The homepage accepts a gesture across the app and leaves sliders in control of their own input.

Each returning surface keeps its source, velocity and gesture. Another icon can launch immediately. Overlapping surfaces share the strongest blur and dim values, and the transition restores the source icon once its remaining displacement is below a CSS pixel.

## Short pulls in 0.6.1

The 1.5 CSS pixel start, 10.5% release distance and 125 ms velocity projection are interaction tuning choices. The recordings establish the shape of interrupted launches, but do not show the underlying touch coordinates. The short pull adds a curved edge that grows with travel and relaxes into the existing long-pull deformation. Browser tests exercise a small lift, a slow return, a held dismissal and a short flick. Hardware touch latency remains unverified.

## Reference sequences

### Siri on iPhone

Source — [MacStories, The New Siri, first video](https://www.macstories.net/stories/ios-and-ipados-27-review/5/). I inspected the 1350 × 2760 recording, approximately 56 fps, at roughly 50 ms intervals around the changes. The device frame is included. The following times are local to that clip.

| Time in clip | Visible change                                                                             | Implementation                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| 0.41–0.52 s  | The island deepens and the status text clears.                                             | Begin at a 124 × 36 capsule in a 393-unit viewport. Hide the simulated status text early.                                    |
| 0.52–0.77 s  | A dark lens grows below the camera. A bright horizontal glint becomes visible.             | Grow toward 158 × 116. Reveal a layered waveform late in the expansion.                                                      |
| 0.8–3.4 s    | The lens stays near the top. A narrow line pulses with warmer and cooler edges.            | A canvas draws superimposed waves. Drive amplitude with the level prop.                                                      |
| 3.45–3.96 s  | The bright line condenses and a dot shifts left. A ring of dots appears beside the camera. | The thinking phase contracts vertically and widens to a capsule. The demo approximates the traveling point with a crossfade. |
| 6.65–7.0 s   | The capsule spreads into a near-full-width reply, followed by the weather card.            | The answer phase widens first and delays content opacity.                                                                    |
| 9.1–9.46 s   | The reply withdraws and status items reappear.                                             | Reverse progress to return to the island.                                                                                    |

The outer width at rest is about 40% of the visible phone screen in the sampled view. The lower part of the material shows distorted icons. The browser version uses a displacement map with a translucent gradient fallback. The original compositing pipeline, precise refraction and audio processing remain unknown.

### Siri on iPad

Source — [MacStories, The New Siri, second video](https://www.macstories.net/stories/ios-and-ipados-27-review/5/). I sampled the 3000 × 2300 recording, approximately 54 fps, using 25 consecutive top-edge crops spaced about 18.37 ms apart from 1.120 s to 1.561 s. I also compared 14 exit crops from 5.914 s to 6.153 s. The tablet lens samples the supplied scene with a 256 × 256 displacement map. Refraction increases near the rim, with a vertical bias, a soft focus pass and a moving highlight.

| Time in clip       | Observation                                                                           | Implementation                                                                               |
| ------------------ | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 1.10–1.19 s        | A scallop forms at the bezel. The shoulders are wider than the neck.                  | A pair of cubic curves connects the top edge to a dark lens.                                 |
| 1.23–1.30 s        | The drop lengthens, narrows at its top and separates.                                 | Collapse the neck over the middle of the spring.                                             |
| 1.34–1.51 s        | The lens is round and clear of the edge. The bright line stabilizes.                  | Use a 90.5-unit diameter and a 27.5-unit gap in a 1194-unit viewport.                        |
| 5.90–6.10 s        | The lens retracts to a small dark scallop, then clears.                               | Reverse the silhouette with a shorter, critically damped return.                             |
| 7.2–9.8 s, 18–22 s | Partial pulls begin at different horizontal positions. Some return without detaching. | Accept an origin as a percentage of width. A short drag cancels, a committed pull recenters. |

The visible width in the clip is roughly 8% of the display. The final size in the playground is about 7.6%. The recentering curve, commitment threshold, thinking state and reply layout on iPad are estimates. Only the entry and withdrawal are directly sampled for that device.

### Spotlight and Search or Ask

[Apple's Spotlight instructions](https://support.apple.com/en-us/118232) describe the Home Screen gesture. [Apple's iPadOS 27 notes](https://support.apple.com/en-mide/149075) describe the top-edge entry. Search and Siri integration depends on device support and configuration.

**iPhone.** In the [WWDC26 keynote near 39:40](https://developer.apple.com/videos/play/wwdc2026/101/?time=2380), the search field opens on the Lock Screen. I examined the 960 × 540, 29.97 fps video around that cut. Relative to the first obvious expansion, the island is already wider by about 2 frames, the keyboard has moved most of its distance by about 6 frames and both are close to rest by 10–12 frames, about 330–400 ms. The wallpaper stays legible. The demo uses this timing on a Home Screen with suggestions, a context that differs from the keynote.

**iPad.** In the [iPad Siri video](https://www.macstories.net/stories/ios-and-ipados-27-review/5/), the drop is visible at 10.21 s and still narrow at 10.41 s. The field begins widening around 10.45 s. The suggestion row is visible by 10.51 s. The field reaches almost full width around 10.62–10.71 s. Its width is roughly one third of the display. The app grid stays visible. No software keyboard appears in this sequence. The playground reproduces this hardware-keyboard configuration. Use the keyboard slot for a software keyboard.

The tablet uses a longer response and holds most width expansion until progress reaches 0.855. At default settings, the width changes rapidly from about 235 to 400 ms. The phone expands horizontally from the beginning. Both can be scrubbed in the same inspector.

### iPad menu bar

In [MacStories, iPadOS, menu bar video](https://www.macstories.net/stories/ios-and-ipados-27-review/8/), the active app name is visible at 1.81 s. Menu names appear beside it by 2.01 s. Around 4.83–5.01 s they fade out while the time and app name remain. These 200 ms samples bound the visible change loosely. The demo toggles the reveal by tapping. The recording uses a pointer. Opening individual menus is a separate interaction.

### App launch and return

**Phone Dock.** One reference is a supplied 1180 × 2556 screen recording. I sampled its presentation timestamps and measured the last Safari sequence on a 390 × 845 grid. The recording does not independently establish the OS build. The source icon occupies (120, 747) to (183, 810). The table gives approximate bounds before taper and corner clipping.

| Event              | Offset | Window (x, y, width, height) | Visual cue                                                |
| ------------------ | ------ | ---------------------------- | --------------------------------------------------------- |
| Open at 38.558 s   | 0 ms   | 120, 747, 63, 63             | The screen behind the icon is sharp.                      |
| Open               | 50 ms  | 77, 505, 176, 236            | The top edge leads. The app replaces the compass.         |
| Open               | 100 ms | 30, 223, 303, 517            | The short edge still points at the Dock.                  |
| Open               | 200 ms | 3, 28, 380, 784              | Most of the width is in place. Vertical travel continues. |
| Return at 38.908 s | 100 ms | 100, 103, 231, 500           | The center moves up and right during the swipe.           |
| Return             | 200 ms | 142, 331, 127, 184           | The bottom edge narrows and the compass reappears.        |
| Return             | 250 ms | 141, 534, 81, 97             | The icon is opaque and still above the Dock.              |
| Return             | 400 ms | 125, 719, 63, 65             | The icon finishes most of its size change before landing. |

### Version 0.4 calibration

The measurement set contains 971 samples across 38 events. The library build solves for the springs before packaging. A trial that fitted both recordings together gave response periods of 258.5 and 335 ms and took about 24 ms for the fit and first curve construction on this machine. It also let the older comparison clip influence phone timing.

| Recording                                               | Events | Use in 0.4                                                                                                                                      |
| ------------------------------------------------------- | -----: | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Phone capture at 14-06-34, 1180 × 2556, about 59.63 fps |     28 | 25 retained for phone timing. The fit excludes a sideways Phone close and two atypical Safari launches.                                         |
| Split-screen comparison at 30 fps, slowed 3×            |     10 | Six grid events include three launches used as shape references. The left pane is labeled iOS 26. Its timing and four Dock events are excluded. |

The least-squares fit aligns the start of each event and estimates a common response from normalized width. Launch and contraction periods are 275.7 and 360.4 ms, both critically damped. Root mean square errors in normalized width are 0.026 and 0.087 for the fitted spring curves. These errors describe the calibration step. They do not measure the rendered result. A tap to close includes extra time for the initial lift, estimated at half a launch period.

For each opening, the estimator measures the difference between width and height progress, the gap between upper and lower spans, and the shift between their centers. It takes medians within events and then across events. The same method estimates blur, dimming and roundness. The resulting coefficients drive continuous functions of progress, icon offset and aspect ratio. The equations include manually tuned gains. The build excludes the raw measurements, reference images and fitting code from the library.

**Other origins.** For the grid I inspected Clock on the right phone in [iAppleBytes at 81 seconds](https://www.youtube.com/watch?v=xAtXdiDB2lE&t=81s), including its return around 83.08 seconds. The filmed display has exposure changes, blended frames and hand occlusion. A second supplied slow-motion comparison labels its left pane iOS 26 and its right pane Yours (v1320d). The left pane informs the grid shape estimates above. Near the screen center there is little taper, and top-row icons reverse the direction of the Dock taper. On iPad, a destination rectangle can represent a floating window. iPad launch timing remains an estimate.

### Swipe distance, interruptions and edge shape

In the additional iPhone recording, the fast Safari return starts near 22.948 s. The window briefly shrinks to roughly half the width of the original icon before settling. In the rightmost Dock launch near 35.747 s, the top of the window reaches y ≈ 505 by 50 ms. The bottom reaches y ≈ 740. At 67 ms, the top is near 396 while the bottom remains near 730. The left side travels much farther than the right. The window starts returning before it fills the screen.

Each horizontal line keeps a single height, including the text. The displacement map narrows the line around an anchor biased toward the selected icon. A curved outline uses the same function. During a swipe, upward distance sets the scale, sideways movement shifts the center and holding still reduces the momentum and blur. After release the two widths, height and center follow separate springs. Speed and distance control the contraction and rebound. The default tap animation uses the fitted spring. The gesture model extrapolates to other inputs.

The recording has no touch coordinates. The fast flick simulation assumes 46% upward travel with a release speed of 4.8 screen heights per second. The edge interruption assumes a grab at 106 ms followed by a 4% pull and a release near 132 ms. The previous version uses its earlier drag mapping for these estimates.

### Interrupted right Dock launch in 0.4

The local reversal viewer shows the original recording and two Chromium renders at 33 presentation timestamps starting near 35.747 s. Both renders share reconstructed stills and the same estimated swipe, including 2.5% rightward travel and an upward release speed of 1.8 viewport heights per second. The return covers frames 9–29 in the viewer. Duplicate source frames count toward every average.

| Mean absolute error                               | Samples |   0.3 |   0.4 |
| ------------------------------------------------- | ------: | ----: | ----: |
| Window left, top, width and height in CSS pixels  |      21 |  7.18 |  3.98 |
| Visible dark silhouette bounds in CSS pixels      |      21 |  6.98 |  4.85 |
| RGB channels during return, out of 255            |      21 | 13.41 | 12.68 |
| RGB channels across launch and return, out of 255 |      33 | 14.55 | 14.27 |

The bounds score compares the largest connected dark region below the status area in the recording with the pre-clip rectangle in the browser at 390 × 845. The silhouette score applies the same threshold to the final pixels in all three views. Both estimates depend on segmentation. Some frames still differ visibly, especially during the first turn. This replay was used for tuning. Its errors cannot predict results for unseen gestures.

The two ends change width independently on release. A velocity-dependent limit lets the narrower end catch up during a short, fast throw. Vertical scaling happens once on the content layer. Horizontal displacement preserves row height. Motion blur approximates a short exposure by projecting edge movement using the current spring or pointer velocity. The browser estimates corner radii from the source and viewport when available.

### Earlier comparison of 0.2 and 0.3

**Comparison method.** Both library versions render against matching still inputs in Chromium. I sampled the renders at the original source timestamps and computed the mean absolute RGB channel difference, averaged over all pixels and frames on a 0–255 scale. The scores include differences in the reconstructed background, UI and compositing. They measure fit to these specific samples, with no independent device validation. Lower is closer.

| Sequence                      | Samples |   0.2 |   0.3 |
| ----------------------------- | ------: | ----: | ----: |
| Safari launch                 |      21 |  3.48 |  3.16 |
| Safari return                 |      36 |  7.21 |  6.60 |
| Fast Safari flick             |      21 | 12.56 |  8.45 |
| Interrupted right Dock launch |      25 | 23.32 | 14.54 |
| iPad Siri entry               |      25 |  3.93 |  3.62 |
| iPad Siri withdrawal          |      14 |  4.07 |  3.91 |

The local comparison includes frame stepping and a source overlay. The two standard Safari sequences and iPad entry reuse reference frames decoded from the previous comparison export. The other sequences use newly extracted frames. Repeated frames remain in the score. Some individual frames regress, particularly during the edge reversal and icon handoff. Reference video and stills are excluded from the library and playground. The browser blur, synthetic waveform and refraction approximate native rendering. The comparison does not establish pixel parity.

## Version 0.6 genie transitions

The outer-icon return uses six measured curves for width, height, upper edge, nearest side, taper and content handoff. The calibration script aligns the six accepted outer Dock closes at half of the vertical return. It takes medians across recordings of the gesture, smooths adjacent samples and expresses the trajectory in spring progress. Results are mirrored using the source position and blended toward the center profile. A live swipe instead starts at the captured pose and uses the measured pointer displacement and velocity. The first drag sample commits before the opening clock stops. The displacement field has no vertical component, so each row stays level through a reversal.

The local comparison uses the interrupted launch at 35.747 s in the 14-06-34 capture. It compares a black silhouette rendered by Chromium with a thresholded dark region in the recording at 390 × 845. It measures the top and bottom plus both sides at 10, 25, 50, 75 and 90 percent of each silhouette’s height. The 6 launch samples averaged 7.81 CSS pixels of absolute error. The 21 samples starting at inferred release averaged 2.37 pixels, down from 3.12 with the earlier field. One intermediate held frame is displayed separately. These are in-sample outline distances. The clip includes repeated frames, and artwork can bias thresholding. Neither the colors nor the actual touch coordinates are measured by this test. The viewer and personal frames remain outside the distribution.

## Web components

The original playground now previews reusable React UI components in compact and wide contexts. It includes the twenty motion families below and seven additional interaction presets. The reference study remains available in development for inspecting the earlier device-specific sequences.

The shared element renders children in a constant-size destination and transforms the visual bounds into the measured source-to-destination path. The glass drop fixes its lens layout and deforms the visible shape with clipping and optical displacement. The search reveal clips a stable-width input and result list. Surface presets animate transform, opacity, filter and clipping properties. Layout dimensions change only when the containing geometry changes, such as resizing a viewport or explicitly choosing a different profile.

| Web interaction | Response / damping | Evidence          |
| --------------- | ------------------ | ----------------- |
| Button expand | 275.7 / 1 open, 360.4 / 1 close | Button extrapolation from recorded launch and return |
| Press feedback  | 230 / .77          | Tuned interaction |
| Drawer          | 430 / .91          | Tuned interaction |
| Tab indicator   | 320 / .83          | Tuned interaction |
| Toast           | 360 / .81          | Tuned interaction |
| Disclosure      | 360 / .96          | Tuned interaction |
| Swipe actions   | 330 / .85          | Tuned interaction |

The Chromium regression suite samples each of the 27 presets at multiple progress values in both profiles and compares their layout box widths and heights. All 54 combinations retained their layout dimensions. Native dialog focus restoration, search focus and keyboard dismissal, and mid-flight swipe interruption also passed. The profile test uses seven synthetic interruptions of the built compact preview at 2× pixel density and records Chromium compositor draws. Physical display cadence and Safari rendering remain unverified.

The earlier version comparisons relate to the original device study. The web components use the same underlying springs where applicable and independent styling. The additional interaction presets are general web implementations and have not been frame-calibrated on physical devices.

## Coverage and timing ledger

Response is the natural period in milliseconds. Damping is a dimensionless ratio. Settle is a computed estimate for a unit step, sampled every 4 ms with position error below 0.001 and speed below 0.025 units per second. Most visible travel finishes earlier. The values describe this package at 1×.

| Study            | iPhone                                  | iPad                                    | Response / damping / settle                      | Basis            |
| ---------------- | --------------------------------------- | --------------------------------------- | ------------------------------------------------ | ---------------- |
| App Launch       | Tapped icon to full screen              | Grid or Dock to full screen             | 275.7 / 1 / 408                                  | Sampled on phone |
| App Close        | Swipe up, return to source              | Return to grid or Dock                  | 498.25 / 1 / 736                                 | Sampled on phone |
| App Switcher     | Active card recedes and shifts right    | Smaller windows spread into an overview | 490 / .83 / 680                                  | Documented       |
| Folder           | Zoom a group over blurred icons         | Center the same grid on a wider canvas  | 390 / .80 / 536                                  | Study            |
| Unlock           | Lift clock, settle grid                 | Wider clock layout, same travel         | 520 / .88 / 720                                  | Study            |
| Spotlight Search | Island widens as keys rise              | Drop, widen, show suggestions           | 330 / .91 / 408 phone, 520 / .84 / 724 tablet    | Sampled          |
| Siri AI          | Island, lens, dots, reply               | Bezel, drop, lens                       | 355 / .82 / 492 entry, 168 / 1 / 256 tablet exit | Sampled          |
| Dynamic Island   | Compact capsule to media panel          | No island                               | 370 / .78 / 512                                  | Study            |
| Control Center   | Top-right scale, translate and blur     | Preserve top-right anchor               | 390 / .87 / 544                                  | Study            |
| Notification     | Banner below camera                     | Narrow centered banner                  | 420 / .79 / 572                                  | Study            |
| Sheet            | Rise from lower edge                    | Float, scale and fade at center         | 450 / .90 / 600                                  | Documented       |
| Popover          | Compact trailing panel                  | Trailing panel with more outside space  | 320 / .81 / 448                                  | Study            |
| Navigation Push  | Detail moves left, prior page recedes   | Same movement within the content area   | 430 / .97 / 572                                  | Study            |
| Context Menu     | Source stays sharp over blur            | Same anchor with more space             | 345 / .79 / 480                                  | Study            |
| Alert            | Oversized dialog contracts at center    | Keep dialog compact                     | 310 / .84 / 432                                  | Study            |
| Keyboard         | Software keys move upward               | Docked variant only                     | 360 / .93 / 420                                  | Study            |
| Toggle           | Thumb stretches, travels, relaxes       | Same local movement                     | 285 / .76 / 400                                  | Study            |
| Dock             | No separate in-app reveal in this study | Reveal from bottom                      | 350 / .83 / 484                                  | Documented       |
| Window Resize    | Outside this phone profile              | Full screen to offset window            | 480 / .90 / 640                                  | Documented       |
| Menu Bar         | Outside this phone profile              | Reveal labels in place                  | 310 / .92 / 352                                  | Sampled          |

Supporting material includes Apple's [iPhone gestures](https://support.apple.com/en-az/guide/iphone/iphfdf164cac/27/ios/27), [switching apps on iPad](https://support.apple.com/en-ie/guide/ipad/ipad619935ea/27/ipados/27), [iPad windows](https://support.apple.com/guide/ipad/work-with-multiple-windows-at-the-same-time-ipad08c9970c/ipados) and [sheet design guidance](https://developer.apple.com/design/human-interface-guidelines/sheets). The study names describe motion examples. They do not imply the demo simulates a full operating system.

## Additional motion to verify

This register records gaps to prevent treating the library as an exhaustive inventory. Each item needs fresh captures for the intended hardware and build. No durations have been assigned.

| Family                | iPhone capture                                                        | iPad capture                                            | What to compare                                     |
| --------------------- | --------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------- |
| Launch variants       | Folder, widget, Spotlight, missing icon, cold start                   | Dock, search, restored window                           | Source fallback, snapshot handoff and center path   |
| App switching         | Flick home, pause, dismiss card, bottom-edge switch                   | Exposé, four-finger swipe, keyboard switcher            | Release velocity, overlap and cancellation          |
| Home editing          | Long press, jiggle, drag, reorder, pages, App Library                 | Widget resizing, wide layout and Dock reorder           | Neighbor displacement, lift shadow and snap         |
| Lock and wake         | Wake, always-on, Face ID, wallpaper change                            | Wake, unlock and rotation on supported hardware         | Clock, depth, opacity and content staging           |
| Notifications         | Notification Center, stack expansion, inline reply, clear             | Wide layout and pointer dismissal                       | Group spacing, mask and keyboard timing             |
| Live activities       | Compact, minimal, expanded and competing activities                   | Lock Screen presentations where available               | Source bounds, text delay and device cutouts        |
| System panels         | Volume, brightness, Focus, media output and power                     | Keyboard shortcuts and pointer variants                 | Slider stretch, expansion origin and dismissal      |
| Navigation            | Back swipe cancel, tab change, toolbar collapse, title morph          | Sidebar, split view and columns                         | Parallax, scroll coupling and safe areas            |
| Sheets and menus      | Detents, nested dismissal, action sheet, share                        | Popover adaptation, menu tracking, pointer hover        | Dim layer, anchor and detent thresholds             |
| Text and input        | Caret, selection loupe, dictation, paste, emoji                       | Pencil, handwriting, floating and split keyboards       | Attachment, delayed controls and occlusion          |
| Touch feedback        | Tap compression, long press, picker, swipe actions                    | Pointer magnetism and drag handles                      | Contact, release and hover states                   |
| Scrolling             | Rubber banding, refresh, deceleration, scroll to top                  | Trackpad momentum and nested scrolling                  | Velocity decay and content offsets                  |
| Glass                 | Tab selection, accessory merge, focus, tint changes                   | Toolbar and window changes                              | Lens edge, text contrast and fallback               |
| Siri and intelligence | Invocation, cancellation, streaming text, errors, Visual Intelligence | Off-center pulls, Pencil selection and multitasking     | Phase order, waveform energy and reply handoff      |
| Multitasking          | Orientation and resizable hardware profiles                           | Tiling, minimize, zoom, Stage Manager, external display | Window crop, shadows and coordinate changes         |
| System handoffs       | AirDrop, calls, permissions, authentication                           | Continuity, hardware keyboard and external displays     | Origin, completion, interruption and error paths    |
| Built-in apps         | Camera, Photos zoom, Maps, Music, Messages effects, Safari tabs       | Multiwindow versions of each                            | App-owned transitions separately from system motion |

## How to calibrate another build

Record the exact hardware, OS build, logical resolution, display zoom, refresh mode, keyboard state, motion accessibility settings and multitasking mode. Keep the recording at original speed. Capture several trials, including cancellations, on each device. Use presentation timestamps when the source is variable frame rate. A screen recording may sample fewer frames than the display presents.

For each trial, mark the first change, release, maximum travel, first target crossing and last visible change. Measure center, width, height, radius and opacity separately in screen-relative units. Compare the browser and device at equal timestamps. Fit response and damping to the center path first, then adjust the geometry and content handoff independently. Report median and range across trials. Keep outliers for dropped frames and interrupted gestures separate. Test at 1× and review slow motion only as a diagnostic.

[Apple's spring session](https://developer.apple.com/videos/play/wwdc2023/10158/) explains continuity and initial velocity. The implementation solves a damped unit-mass oscillator analytically. Browser tests verify its sampling math, not physical display frame rates. [Reduce Motion on Apple devices](https://support.apple.com/en-us/111781) can substitute dissolves. This library jumps to the final pose and stops decorative motion by default when the browser requests reduced motion. Explicit scrubbing still lets a user inspect an intermediate pose.
