import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const noticeFiles = [
  'node_modules/@moerat/liquid-glass/LICENSE',
  'demo/media/FONT-LICENSE.txt',
  'demo/media/MONO-LICENSE.txt',
  'demo/media/sources.txt',
  'demo/vendor/motion-primitives/LICENSE',
]

export default defineConfig({
  resolve: { dedupe: ['react', 'react-dom'] },
  plugins: [
    {
      name: 'glass-license',
      transformIndexHtml(html) {
        return html.replace('</body>', '<!-- third-party notices: /third-party-notices.txt -->\n</body>')
      },
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'third-party-notices.txt',
          source: noticeFiles.map((path) => readFileSync(path, 'utf8')).join('\n\n'),
        })
      },
    },
  ],
  build: { outDir: 'playground-dist' },
  appType: 'spa',
})
