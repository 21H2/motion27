import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  resolve: { dedupe: ['react', 'react-dom'] },
  plugins: [
    viteSingleFile(),
    {
      name: 'glass-license',
      transformIndexHtml(html) {
        const license = [
          'node_modules/@moerat/liquid-glass/LICENSE',
          'demo/media/FONT-LICENSE.txt',
          'demo/media/MONO-LICENSE.txt',
          'demo/media/sources.txt',
          'demo/vendor/motion-primitives/LICENSE',
        ]
          .map((path) => readFileSync(path, 'utf8').replace(/--+/g, '—'))
          .join('\n')
        return html.replace('</body>', '<!-- @moerat/liquid-glass 0.1.0\n' + license + '-->\n</body>')
      },
    },
  ],
  build: { outDir: 'playground-dist' },
})
