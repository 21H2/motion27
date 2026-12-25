import { chromium } from 'playwright'
import { mkdtempSync, writeFileSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { serveDist } from './serveDist.mjs'

// Put examples under the package root so TypeScript uses the public "exports" map.
const output = mkdtempSync(resolve('.examples-'))
let browser
let server
try {
  server = await serveDist(5120)
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:5120/components/launch')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const names = await page.locator('nav .library button').allTextContents()
  assert.equal(names.length, 45)
  for (const [i, name] of names.entries()) {
    await page.locator('nav').getByText(name, { exact: true }).click()
    await button('View code').click()
    writeFileSync(join(output, 'study' + i + '.tsx'), await page.getByRole('dialog').locator('pre').innerText())
    await button('Close').click()
  }
  readFileSync('README.md', 'utf8')
    .split('```tsx')
    .slice(1)
    .forEach((ex, i) => {
      writeFileSync(join(output, 'example' + i + '.tsx'), ex.split('```')[0])
    })
  execFileSync(
    process.execPath,
    [
      'node_modules/typescript/bin/tsc',
      '--strict',
      '--noUnusedLocals',
      '--jsx',
      'react-jsx',
      '--moduleResolution',
      'bundler',
      '--module',
      'esnext',
      '--target',
      'es2021',
      '--noEmit',
      ...readdirSync(output).map((f) => join(output, f)),
    ],
    { stdio: 'inherit' },
  )
  console.log('Prerendered playground, 45 generated snippets and README examples passed.')
} finally {
  await browser?.close()
  server?.close()
  rmSync(output, { recursive: true, force: true })
}
