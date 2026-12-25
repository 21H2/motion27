import { Wordmark } from './Wordmark'
import { CLICKY_URL, GITHUB_URL, NPM_URL, STICKIES_URL, AUTHOR } from './seo'

export function SiteFooter() {
  return (
    <footer className="m-bottom m-wrap">
      <Wordmark />
      <nav aria-label="Related sites">
        <a href={AUTHOR.url}>Umesh Kumar Sharma</a>
        <a href={CLICKY_URL}>Clicky</a>
        <a href={STICKIES_URL}>Stickies UI</a>
        <a href="/docs">Docs</a>
        <a href={NPM_URL}>@mushe/motion27</a>
        <a href={GITHUB_URL}>GitHub</a>
        <a href="/third-party-notices.txt">Licenses</a>
      </nav>
    </footer>
  )
}
