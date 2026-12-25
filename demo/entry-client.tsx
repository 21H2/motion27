import { createRoot, hydrateRoot } from 'react-dom/client'
import { DemoApp } from './main'
import { parseRoute, canonicalPath, currentUrl } from './routes'

const route = parseRoute(currentUrl())
const canonical = canonicalPath(route)
const legacyQuery =
  typeof window !== 'undefined' &&
  window.location.protocol !== 'file:' &&
  (window.location.search.includes('playground=') ||
    window.location.search.includes('glass=') ||
    window.location.search.includes('docs=')) &&
  canonical !== '/'

if (legacyQuery) {
  window.location.replace(canonical)
} else {
  const root = document.getElementById('root')!
  const app = <DemoApp />
  if (root.hasChildNodes()) hydrateRoot(root, app)
  else createRoot(root).render(app)
}
