import { renderToString } from 'react-dom/server'
import { DemoApp } from './main'
import { parseRoute } from './routes'
import { headTags, seoFor } from './seo'

export function render(url: string) {
  const route = parseRoute(url)
  return {
    html: renderToString(<DemoApp url={url} />),
    head: headTags(route),
    seo: seoFor(route),
    route,
  }
}

export { allPages } from './seo'
export { parseRoute } from './routes'
