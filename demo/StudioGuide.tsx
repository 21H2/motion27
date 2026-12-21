import { useEffect, useRef, useState } from 'react'
import { Check, Copy, ArrowUpRight } from 'lucide-react'

function CodeBlock({ code, label = 'example.tsx' }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="studio-code">
      <div className="studio-codebar">
        <span>{label}</span>
        <button aria-label={'Copy ' + label} onClick={copy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span role="status">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre tabIndex={0}>
        <code>
          {code.split('\n').map((line, i) => (
            <span className="studio-code-line" key={i}>
              <i aria-hidden>{i + 1}</i>
              <span data-import={line.startsWith('import') || undefined}>{line || ' '}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
export function StudioGuide({
  view,
  title,
  description,
  hint,
  code,
  glass,
}: {
  view: string
  title: string
  description: string
  hint: string
  code: string
  glass: boolean
}) {
  return (
    <div className="studio-guide">
      <div className="studio-guide-intro">
        <span className="studio-eyebrow">
          {view === 'code' ? 'React integration' : 'Component guide'}
        </span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {view === 'usage' && (
        <>
          <section>
            <h3>
              <span>01</span>Try it
            </h3>
            <p>{hint}</p>
          </section>
          <section>
            <h3>
              <span>02</span>Installation
            </h3>
            <p>
              Install the package in your React project, then import the component and its stylesheet.
            </p>
            <CodeBlock label="Terminal" code="npm i @mushe/motion27" />
          </section>
        </>
      )}
      <section>
        <h3>
          <span>{view === 'usage' ? '03' : '01'}</span>Usage
        </h3>
        <p>
          {glass
            ? 'Place your controls inside a GlassScene. Use the settings panel to adjust material, appearance, and reduced motion.'
            : 'This example reflects the selected size and spring settings. Connect the component to your own content and state.'}
        </p>
        <CodeBlock code={code} />
      </section>
      <section className="studio-guide-notes">
        <h3>
          <span>{view === 'usage' ? '04' : '02'}</span>Interaction notes
        </h3>
        <dl>
          <div>
            <dt>Keyboard</dt>
            <dd>
              Tab moves between controls. Enter or Space activates buttons. Escape dismisses supported
              overlays.
            </dd>
          </div>
          <div>
            <dt>Reduced motion</dt>
            <dd>
              The library follows the system preference. Use the switch in the settings panel to preview
              it.
            </dd>
          </div>
          <div>
            <dt>Layout</dt>
            <dd>
              Fixed destination dimensions keep your content stable during transitions. Compact and Wide
              change the preview size.
            </dd>
          </div>
        </dl>
      </section>
      <a
        className="studio-source"
        href="https://github.com/21H2/motion27"
        target="_blank"
        rel="noreferrer"
      >
        View source on GitHub <ArrowUpRight size={14} />
      </a>
    </div>
  )
}
