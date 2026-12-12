// Downloads the artwork that no local source holds into vendor/web/, with the
// URL of each file in vendor/web/sources.json. Keeps what it already has.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'
import { companies, domainOf, norm } from './companies.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const hubDir = join(process.env.INFERICON_SOURCES ?? join(root, '..'), 'compute-hub')
const web = join(root, 'vendor/web')
const modelsdevDir = join(root, 'vendor/modelsdev')
const snapshots = join(root, 'data/snapshots')
for (const d of [web, modelsdevDir, snapshots, join(root, '.build')]) mkdirSync(d, { recursive: true })

const UA = 'Mozilla/5.0 (compatible; logo-collector/1.0)'
async function get(url, limit = 3_000_000) {
  const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const body = Buffer.from(await res.arrayBuffer())
  if (body.length > limit) throw new Error('too large')
  return { body, url: res.url }
}
const save = (p, v) => writeFileSync(p, `${JSON.stringify(v, null, 1)}\n`)

// --- snapshots of the public directories ---
const orFile = join(snapshots, 'openrouter-providers.json')
const mdFile = join(snapshots, 'modelsdev-providers.json')
if (!existsSync(orFile) || process.argv.includes('--refresh')) {
  const { data } = JSON.parse((await get('https://openrouter.ai/api/v1/providers')).body)
  save(
    orFile,
    data
      .filter((p) => p.slug !== 'fake-provider' && p.slug !== 'stealth')
      .map((p) => {
        const link = p.status_page_url ?? p.privacy_policy_url ?? p.terms_of_service_url
        const host = domainOf(link)?.replace(/^(status|trust|legal)\./, '') ?? null
        return { id: p.slug, name: p.name, url: host && `https://${host}` }
      }),
  )
}
if (!existsSync(mdFile) || process.argv.includes('--refresh')) {
  const data = JSON.parse((await get('https://models.dev/api.json', 20_000_000)).body)
  save(
    mdFile,
    Object.values(data).map((p) => {
      const host = domainOf(p.doc)
      return { id: p.id, name: p.name, url: host && `https://${host}` }
    }),
  )
}

const hub = readdirSync(join(hubDir, 'data/organizations'))
  .sort()
  .map((f) => parse(readFileSync(join(hubDir, 'data/organizations', f), 'utf8')))
const all = companies(hub)

async function pool(items, size, work) {
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) await work(items[next++])
    }),
  )
}

// --- vector logos from models.dev (MIT) ---
// A provider with no logo gets a default drawing, which must not pass as one.
const fallback = (await get('https://models.dev/logos/zz-no-such-provider.svg')).body.toString()
const mdProviders = JSON.parse(readFileSync(mdFile, 'utf8'))
await pool(mdProviders, 12, async (p) => {
  const file = join(modelsdevDir, `${p.id}.svg`)
  if (existsSync(file)) return
  try {
    const { body } = await get(`https://models.dev/logos/${encodeURIComponent(p.id)}.svg`)
    if (body.toString() !== fallback) writeFileSync(file, body)
  } catch (e) {
    console.warn(`models.dev ${p.id}: ${e.message}`)
  }
})

// --- site icons for companies that have no raster logo yet ---
const sourcesFile = join(web, 'sources.json')
const sources = existsSync(sourcesFile) ? JSON.parse(readFileSync(sourcesFile, 'utf8')) : {}

function kind(body) {
  if (body.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png'
  if (body[0] === 0xff && body[1] === 0xd8) return 'jpg'
  if (body.subarray(0, 4).equals(Buffer.from([0, 0, 1, 0]))) return 'ico'
  if (body.subarray(0, 4).toString() === 'GIF8') return 'gif'
  if (body.subarray(8, 12).toString() === 'WEBP') return 'webp'
  if (
    /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg\b/i.test(
      body.subarray(0, 2000).toString(),
    )
  )
    return 'svg'
  return null
}

function width(file) {
  const out = execFileSync('sips', ['-g', 'pixelWidth', file], { stdio: ['ignore', 'pipe', 'ignore'] }).toString()
  return Number(/pixelWidth: (\d+)/.exec(out)?.[1] ?? 0)
}

/** Writes `body` as a PNG or JPEG of at least 32 px, or throws. */
function keep(id, body) {
  const type = kind(body)
  if (!type) throw new Error('not an image')
  const raw = join(root, '.build', `fetch-${id}.${type}`)
  writeFileSync(raw, body)
  const name = `${id}.${type === 'jpg' ? 'jpg' : 'png'}`
  const out = join(web, name)
  if (type === 'svg') execFileSync(join(root, '.build/rasterize'), [raw, out], { stdio: 'ignore' })
  else {
    if (width(raw) < 32) throw new Error('smaller than 32 px')
    execFileSync('sips', ['-s', 'format', type === 'jpg' ? 'jpeg' : 'png', '-Z', '256', raw, '--out', out], {
      stdio: 'ignore',
    })
  }
  return name
}

const decode = (s) => s.replace(/&amp;/g, '&')
function candidates(html, base) {
  const found = []
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const rel = /rel=["']?([^"'>]+)/i.exec(tag)?.[1]?.toLowerCase() ?? ''
    const href = /href=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i.exec(tag)
    if (!href || !/icon/.test(rel) || /mask-icon/.test(rel)) continue
    const size = Number(/sizes=["']?(\d+)/i.exec(tag)?.[1] ?? 0)
    try {
      found.push({
        url: new URL(decode(href[1] ?? href[2] ?? href[3]), base).href,
        score: (/apple/.test(rel) ? 1000 : 0) + size,
      })
    } catch {}
  }
  const paths = ['/apple-touch-icon.png', '/favicon.ico'].map((p) => new URL(p, base).href)
  return [...found.sort((a, b) => b.score - a.score).map((f) => f.url), ...paths].filter((u) =>
    u.startsWith('https://'),
  )
}

async function fromSite(company) {
  const page = await get(company.url.replace(/^http:/, 'https:'))
  const html = page.body.toString()
  const title = /<title[^>]*>([^<]*)/i.exec(html)?.[1]?.trim() ?? ''
  if (/domain .{0,20}for sale|buy this domain|parked/i.test(title)) throw new Error(`parked: ${title}`)
  for (const url of candidates(html, page.url)) {
    try {
      return { file: keep(company.id, (await get(url)).body), source: url, title }
    } catch {}
  }
  throw new Error('no usable icon')
}

async function fromGithub(company) {
  const url = `https://github.com/${company.github}.png?size=256`
  return { file: keep(company.id, (await get(url)).body), source: url, title: '' }
}

// The icon of a shared host is the host's mark, not the company's.
const HOSTS = /(^|\.)(github\.com|twitter\.com|x\.com|huggingface\.co|npmjs\.com|pypi\.org|learn\.microsoft\.com)$/
const OWN_HOST = new Set(['github', 'x', 'hugging-face', 'huggingface', 'npm'])
// Their sites serve a placeholder or the default icon of a site builder.
const PLACEHOLDER = new Set(['gds-holdings', 'rivos', 'kunlunxin', 'samsung-catalyst-fund'])
const missing = all.filter(
  (c) =>
    !PLACEHOLDER.has(c.id) && !(c.hubLogo && existsSync(join(hubDir, 'apps/web/public', c.hubLogo))) && !sources[c.id],
)
console.log(`${all.length} companies, ${missing.length} without a raster logo`)
const failed = []
await pool(missing, 12, async (company) => {
  const shared = company.domain && HOSTS.test(company.domain) && !OWN_HOST.has(company.id)
  const tries = [
    company.url && !shared && (() => fromSite(company)),
    company.github && (() => fromGithub(company)),
  ].filter(Boolean)
  let error = 'no address'
  for (const attempt of tries) {
    try {
      sources[company.id] = await attempt()
      return
    } catch (e) {
      error = e.cause?.code ?? e.message
    }
  }
  failed.push(`${company.id} (${company.domain}): ${error}`)
})
save(sourcesFile, Object.fromEntries(Object.entries(sources).sort(([a], [b]) => a.localeCompare(b))))
console.log(`fetched ${missing.length - failed.length}, failed ${failed.length}`)
console.log(failed.sort().join('\n'))
// A site whose title does not name the company may be the wrong site.
console.log('check these titles:')
for (const c of missing) {
  const s = sources[c.id]
  if (s?.title && !norm(s.title).includes(norm(c.name.split(' ')[0])))
    console.log(`  ${c.id} (${c.domain}): ${s.title.slice(0, 80)}`)
}
