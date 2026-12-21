import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ExpandButton, MotionDialog, SearchReveal, MotionSurface, useMotionController } from '../src'
import '../src/styles.css'

function Fixture() {
  const [dialog, setDialog] = useState(false)
  const [search, setSearch] = useState(false)
  const [query, setQuery] = useState('')
  const panel = useMotionController({ preset: 'drawer', distance: 160, direction: 'right' })
  return (
    <>
      <ExpandButton label="Download file" trigger="Get file">
        {({ close }) => <button onClick={close}>Cancel download</button>}
      </ExpandButton>
      <button onClick={() => setDialog(true)}>Open dialog</button>
      <button onClick={() => setSearch(true)}>Open search</button>
      <button onClick={panel.toggle}>Toggle drawer</button>
      <MotionDialog open={dialog} onDismiss={() => setDialog(false)} label="Confirm">
        <button onClick={() => setDialog(false)}>Done</button>
      </MotionDialog>
      <div style={{ height: 400, position: 'relative' }}>
        <SearchReveal
          open={search}
          value={query}
          onChange={setQuery}
          onDismiss={() => setSearch(false)}
        />
        <MotionSurface
          {...panel.transition}
          kind="drawer"
          data-testid="drawer"
          style={{ position: 'absolute', width: 200, height: 160 }}
        >
          <button onClick={panel.hide}>Close drawer</button>
        </MotionSurface>
      </div>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<Fixture />)
