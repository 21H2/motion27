import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const outDir = 'playground-dist'
const origin = 'https://motion27.umesh.lol'

function fileFor(path) {
  if (path === '/') return join(outDir, 'index.html')
  const url = new URL(path, origin)
  const glass = url.searchParams.get('glass')
  const playground = url.searchParams.get('playground')
  if (glass) return join(outDir, 'glass', glass, 'index.html')
  if (url.searchParams.has('docs')) return join(outDir, 'docs-preview', 'index.html')
  if (playground) return join(outDir, 'components', playground, 'index.html')
  return join(outDir, 'index.html')
}

function inject(template, head, html) {
  let page = template.replace(/<title>[\s\S]*?<\/title>\s*/i, '')
  page = page.replace(/<meta\s+name="description"[^>]*>\s*/i, '')
  page = page.replace('</head>', `    ${head}\n  </head>`)
  if (!page.includes('<div id="root"></div>') && !page.includes('<div id="root">'))
    throw new Error('Missing root element in template')
  page = page.replace(/<div id="root"><\/div>/, `<div id="root">${html}</div>`)
  return page
}

const { render, allPages } = await import(
  pathToFileURL(join(process.cwd(), 'playground-ssr/entry-server.js')).href
)
const pages = allPages()
const template = readFileSync(join(outDir, 'index.html'), 'utf8')
for (const page of pages) {
  const rendered = render(origin + page.path)
  const output = inject(template, rendered.head, rendered.html)
  const file = fileFor(page.path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, output)
  const text = output
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length < 80) throw new Error(page.path + ' prerendered text is too short')
  if (!output.includes('rel="canonical"')) throw new Error(page.path + ' missing canonical')
  if (output.includes('/demo/media/')) throw new Error(page.path + ' still references source media paths')
  console.log(page.path, output.length, 'bytes', text.length, 'chars')
}
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (page) => `  <url>
    <loc>${origin}${page.path}</loc>
  </url>`,
  )
  .join('\n')}
</urlset>
`
writeFileSync(join(outDir, 'sitemap.xml'), sitemap)
writeFileSync(
  join(outDir, 'robots.txt'),
  'User-agent: *\nAllow: /\n\nSitemap: https://motion27.umesh.lol/sitemap.xml\n',
)
