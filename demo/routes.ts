import { glassEntries, type GlassId } from './glassPreview'
import { libraryEntries } from './libraryCatalog'
import type { Preset } from '../src'

export const SITE_ORIGIN = 'https://motion27.umesh.lol'

export type Route =
  | { kind: 'home' }
  | { kind: 'docs' }
  | { kind: 'studio'; id: Preset; docs?: boolean }
  | { kind: 'glass'; id: GlassId }
  | { kind: 'reference' }

const presets = new Set(libraryEntries.map((entry) => entry.id))
const glasses = new Set(glassEntries.map(([id]) => id))

export function isPreset(value: string | null | undefined): value is Preset {
  return !!value && presets.has(value as Preset)
}

export function isGlassId(value: string | null | undefined): value is GlassId {
  return !!value && glasses.has(value as GlassId)
}

export function componentPath(id: Preset) {
  return '/components/' + id
}

export function glassPath(id: GlassId) {
  return '/glass/' + id
}

function pathnameOf(url: string) {
  try {
    return new URL(url, SITE_ORIGIN).pathname.replace(/\/+$/, '') || '/'
  } catch {
    return '/'
  }
}

function searchOf(url: string) {
  try {
    return new URL(url, SITE_ORIGIN).searchParams
  } catch {
    return new URLSearchParams()
  }
}

export function parseRoute(url: string): Route {
  const path = pathnameOf(url)
  const params = searchOf(url)
  if (path.endsWith('/reference-studio.html') || path === '/reference-studio.html')
    return { kind: 'reference' }
  if (path === '/docs') return { kind: 'docs' }
  const component = path.match(/^\/components\/([^/]+)$/)
  if (component && isPreset(component[1])) return { kind: 'studio', id: component[1] }
  const glass = path.match(/^\/glass\/([^/]+)$/)
  if (glass && isGlassId(glass[1])) return { kind: 'glass', id: glass[1] }
  if (params.has('docs') && (params.has('playground') || path === '/')) return { kind: 'docs' }
  const playground = params.get('playground')
  if (isPreset(playground)) return { kind: 'studio', id: playground, docs: params.has('docs') }
  const glassQuery = params.get('glass')
  if (isGlassId(glassQuery)) return { kind: 'glass', id: glassQuery }
  return { kind: 'home' }
}

export function canonicalPath(route: Route) {
  if (route.kind === 'docs') return '/?playground=launch&docs=1'
  if (route.kind === 'studio') return '/?playground=' + route.id
  if (route.kind === 'glass') return '/?glass=' + route.id
  if (route.kind === 'reference') return '/reference-studio.html'
  return '/'
}

export function currentUrl() {
  if (typeof window === 'undefined') return SITE_ORIGIN + '/'
  return window.location.href
}

export function navigate(path: string, replace = false) {
  if (typeof window === 'undefined' || window.location.protocol === 'file:') return
  const url = new URL(path, window.location.origin)
  if (replace) history.replaceState(null, '', url)
  else history.pushState(null, '', url)
}
