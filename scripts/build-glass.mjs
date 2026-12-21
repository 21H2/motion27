import { build } from 'esbuild'
import { readFile, writeFile, rm, appendFile } from 'node:fs/promises'
const license = await readFile('node_modules/@moerat/liquid-glass/LICENSE', 'utf8')
await build({
  entryPoints: ['src/glassEngine.ts'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2021',
  outfile: 'dist/glassEngine.js',
  banner: { js: '/*! ' + license + ' */' },
})
// This module is private to the lazy browser entry.
await rm('dist/glassEngine.d.ts', { force: true })
await writeFile('dist/THIRD-PARTY-NOTICES.txt', '@moerat/liquid-glass 0.1.0\n' + license)
await appendFile('dist/styles.css', '\n' + (await readFile('src/glass.css', 'utf8')))
