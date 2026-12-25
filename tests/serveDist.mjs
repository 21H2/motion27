import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json',
}

export function serveDist(port, root = 'playground-dist') {
  const base = resolve(root)
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost')
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '')
    let file = normalize(join(base, relative))
    if (file !== base && !file.startsWith(base + sep)) {
      res.writeHead(403)
      res.end()
      return
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file) && existsSync(file + '.html')) file += '.html'
    if (!existsSync(file) && existsSync(join(file, 'index.html'))) file = join(file, 'index.html')
    if (!existsSync(file)) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' })
    res.end(readFileSync(file))
  })
  return new Promise((resolveListen) =>
    server.listen(port, '127.0.0.1', () => resolveListen(server)),
  )
}
