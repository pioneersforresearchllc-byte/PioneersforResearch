// Post-build prerender (runs after `vite build`, see package.json).
//
// Loads src/seo/prerender.ts through Vite (so the @/ aliases and TypeScript
// work), then writes into dist/:
//   - one HTML file per public route (about.html, service/<slug>.html, …),
//     each with its own <head> SEO block and the page text inside #root.
//     Cloudflare Pages serves /about from about.html, ahead of the SPA
//     fallback rule in _redirects; everything else still gets index.html.
//   - sitemap.xml, llms.txt and llms-full.txt.
// Then, on production builds only, it tells IndexNow (Bing, Yandex, Seznam,
// Naver; Bing's index also feeds ChatGPT search and Copilot) which URLs
// changed in the last few days.
//
// It NEVER fails the build: on any error the plain SPA build is left as is.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer, loadEnv } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const SITE = 'https://pioneersresearch.com'
// Public by design: IndexNow proves site ownership by fetching /<key>.txt
// (public/99fe665538b6a554e9ccee791a23c873.txt).
const INDEXNOW_KEY = '99fe665538b6a554e9ccee791a23c873'

const SEO_START = '<!--seo:start-->'
const SEO_END = '<!--seo:end-->'
const BODY_MARK = '<!--pr:body-->'

function fileFor(path) {
  return path === '/' ? join(dist, 'index.html') : join(dist, `${path.slice(1)}.html`)
}

async function pingIndexNow(urls) {
  if (!urls.length) return
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(SITE).host, key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList: urls }),
    })
    console.log(`[prerender] IndexNow: ${urls.length} URL(s) submitted → HTTP ${res.status}`)
  } catch (e) {
    console.warn('[prerender] IndexNow ping failed (ignored):', e?.message ?? e)
  }
}

async function main() {
  const template = readFileSync(join(dist, 'index.html'), 'utf-8')
  const a = template.indexOf(SEO_START)
  const b = template.indexOf(SEO_END)
  if (a < 0 || b < a || !template.includes(BODY_MARK)) {
    console.warn('[prerender] markers missing from dist/index.html — skipped')
    return
  }

  const env = { ...loadEnv('production', root, 'VITE_'), ...process.env }
  const server = await createServer({
    root,
    mode: 'production',
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  let site
  let mod
  try {
    mod = await server.ssrLoadModule('/src/seo/prerender.ts')
    site = await mod.buildSite({
      supabaseUrl: env.VITE_SUPABASE_URL,
      supabaseKey: env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY,
      today: new Date().toISOString().slice(0, 10),
    })
  } finally {
    await server.close()
  }

  for (const page of site.pages) {
    const html =
      template.slice(0, a) + mod.renderHead(page, site) + template.slice(b + SEO_END.length)
    const out = html.replace(BODY_MARK, mod.renderBody(page, site.whatsapp))
    const file = fileFor(page.path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, out, 'utf-8')
  }
  writeFileSync(join(dist, 'sitemap.xml'), site.sitemapXml, 'utf-8')
  writeFileSync(join(dist, 'llms.txt'), site.llmsTxt, 'utf-8')
  writeFileSync(join(dist, 'llms-full.txt'), site.llmsFullTxt, 'utf-8')
  console.log(
    `[prerender] ${site.pages.length} pages, sitemap.xml, llms.txt (${Math.round(site.llmsTxt.length / 1024)} KB), llms-full.txt (${Math.round(site.llmsFullTxt.length / 1024)} KB)`,
  )

  // Production deploys only (Cloudflare Pages sets these), never previews or local builds.
  const production = process.env.CF_PAGES === '1' && (process.env.CF_PAGES_BRANCH || '') === 'main'
  if (production || process.env.INDEXNOW === '1') {
    const urls = site.pages.filter((p) => p.fresh).map((p) => SITE + (p.path === '/' ? '/' : p.path))
    await pingIndexNow(urls)
  }
}

main().catch((e) => {
  console.error('[prerender] failed (ignored, plain SPA build kept):', e)
  process.exitCode = 0
})
