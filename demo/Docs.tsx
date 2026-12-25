import { glassEntries } from './glassPreview'
import { libraryEntries, groups } from './libraryCatalog'
import { Wordmark } from './Wordmark'
import { SiteFooter } from './SiteFooter'
import {
  AUTHOR,
  CLICKY_URL,
  EXAMPLE_COUNT,
  GITHUB_URL,
  GLASS_COMPONENT_COUNT,
  NPM_URL,
  PACKAGE_NAME,
  PACKAGE_VERSION,
  PRESET_COUNT,
  STICKIES_URL,
} from './seo'
import { componentPath, glassPath } from './routes'
import './site.css'
import './docs.css'

const install = `npm install ${PACKAGE_NAME}`
const glassExample = `import { useState } from 'react'
import { GlassScene, GlassTabBar, GlassSlider, GlassSurface } from '${PACKAGE_NAME}'
import '${PACKAGE_NAME}/styles.css'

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
}`
const genieExample = `import { useRef } from 'react'
import { AppTransition, useAppLauncher } from '${PACKAGE_NAME}'
import '${PACKAGE_NAME}/styles.css'

export function Launcher() {
  const source = useRef<HTMLButtonElement>(null)
  const app = useAppLauncher()
  return (
    <div {...app.bind} style={{ position: 'relative', height: 600, overflow: 'hidden' }}>
      <button ref={source} onClick={app.launch}>Notes</button>
      <AppTransition source={source} {...app.transition} icon={<span>Notes</span>}>
        <button onClick={app.close}>Close</button>
      </AppTransition>
    </div>
  )
}`

export function Docs() {
  return (
    <div className="m-site mp-site docs-page">
      <header className="m-header">
        <div className="m-wrap m-head">
          <Wordmark />
          <nav className="m-links" aria-label="Primary">
            <a href="/#components">Components</a>
            <a href="/docs">Docs</a>
            <a href={AUTHOR.url}>Umesh</a>
          </nav>
        </div>
      </header>
      <main className="m-wrap docs-main">
        <p className="docs-kicker">React motion library · v{PACKAGE_VERSION}</p>
        <h1>Motion 27 documentation</h1>
        <p>
          Motion 27 brings iOS-inspired gestures and interruptible springs to React. The library
          includes {PRESET_COUNT} presets, including curved Genie transitions, expanding buttons,
          search, sheets and glass surfaces. Version {PACKAGE_VERSION} adds {GLASS_COMPONENT_COUNT}{' '}
          Liquid Glass components. This site has {EXAMPLE_COUNT} interactive examples.
        </p>
        <section>
          <h2>Install</h2>
          <p>
            Use React and React DOM 18 or newer and an ESM-compatible build tool. Import the
            stylesheet once. For React Server Components, use the interactive exports inside a client
            component.
          </p>
          <pre>
            <code>{install}</code>
          </pre>
        </section>
        <section>
          <h2>Genie animation in React</h2>
          <p>
            Launch and return with a swipe. Bind the pointer handlers to the viewport, keep the icon
            mounted, and let AppTransition bend the content with the edges.
          </p>
          <pre>
            <code>{genieExample}</code>
          </pre>
          <p>
            <a href={componentPath('launch')}>Open the Genie playground</a>
          </p>
        </section>
        <section>
          <h2>Liquid Glass React components</h2>
          <p>
            Place the content and its controls inside the same GlassScene. Keep the image inside the
            scene so the renderer can sample it. Use one scene for related controls.
          </p>
          <pre>
            <code>{glassExample}</code>
          </pre>
        </section>
        <section>
          <h2>Motion presets</h2>
          <p>
            Each preset has a playground with preview, code and usage notes. Compact and Wide change
            the preview size.
          </p>
          {groups.map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.ids.map((id) => {
                  const entry = libraryEntries.find((item) => item.id === id)!
                  return (
                    <li key={id}>
                      <a href={componentPath(id)}>{entry.title}</a>
                      {' — '}
                      {entry.description}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </section>
        <section>
          <h2>Liquid Glass examples</h2>
          <ul>
            {glassEntries.map(([id, title, , description]) => (
              <li key={id}>
                <a href={glassPath(id)}>{title}</a>
                {' — '}
                {description}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Author and related libraries</h2>
          <p>
            Motion 27 is by <a href={AUTHOR.url}>{AUTHOR.name}</a>. See also{' '}
            <a href={CLICKY_URL}>Clicky</a> for tactile React components and{' '}
            <a href={STICKIES_URL}>Stickies UI</a> for interactive sticky notes. Source is on{' '}
            <a href={GITHUB_URL}>GitHub</a> and the package is on <a href={NPM_URL}>npm</a>.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
