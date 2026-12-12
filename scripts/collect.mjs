// Copies the artwork into assets/ and writes catalog/catalog.json.
//
// Sources are sibling checkouts (override with INFERICON_SOURCES) and npm
// packages in node_modules. The result is committed, so a build needs neither.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as simple from 'simple-icons'
import { parse } from 'yaml'
import { CATEGORIES, companies, domainOf } from './companies.mjs'
import { applyContributions, safeSvg } from './contrib.mjs'
import { forCoreSvg } from './coresvg.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sources = process.env.INFERICON_SOURCES ?? join(root, '..')
const hub = join(sources, 'compute-hub')
const inferx = join(sources, 'inferx')
const spot = join(sources, 'compute-spot')
const lobe = join(root, 'node_modules/@lobehub/icons-static-svg')
const lucide = join(root, 'node_modules/lucide-static')
mkdirSync(join(root, '.build'), { recursive: true })
execFileSync('swiftc', ['-O', join(root, 'scripts/rasterize.swift'), '-o', join(root, '.build/rasterize')])
for (const dir of [hub, inferx, spot, lobe, lucide]) {
  if (!existsSync(dir)) throw new Error(`missing source: ${dir}`)
}

const out = join(root, 'assets')
rmSync(out, { recursive: true, force: true })
for (const d of ['brands', 'glyphs', 'directory']) mkdirSync(join(out, d), { recursive: true })

const read = (p) => readFileSync(p, 'utf8')
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const version = (p) => JSON.parse(read(join(p, 'package.json'))).version
const commit = (p) => execFileSync('git', ['-C', p, 'rev-parse', 'HEAD']).toString().trim()

// --- brands: LobeHub vectors first, then what only our repositories hold ---
const brands = {}
const addBrand = (id, variant, from, source, title) => {
  const ext = extname(from).slice(1).toLowerCase()
  brands[id] ??= { name: title ?? id, source, variants: {} }
  const brand = brands[id]
  if (brand.variants[variant]) return
  const rel = `brands/${id}/${variant}.${ext}`
  mkdirSync(join(out, 'brands', id), { recursive: true })
  cpSync(from, join(out, rel))
  brand.variants[variant] = rel
}

// Architect's own artwork comes from its brand kit and wins over other copies.
const kit = join(inferx, 'gui/vendor-internal/brand')
addBrand('architect', 'color', join(kit, 'assets/logos/architect-mark.svg'), '@architect-xyz/brandkit', 'Architect')
const prompt = join(out, 'brands/architect/mono.svg')
// The bare prompt, which the Inference app draws beside model creators.
writeFileSync(
  prompt,
  read(join(inferx, 'gui/packages/ui/public/assets/providers/architect.svg')).replaceAll('#000000', 'currentColor'),
)
brands.architect.variants.mono = 'brands/architect/mono.svg'

// The full logo (mark and wordmark) and the white versions for dark ground.
const logos = join(inferx, 'gui/packages/ui/public/brand')
addBrand('architect', 'full', join(logos, 'full-logo-dark.svg'), 'inferx:brand')
addBrand('architect', 'full-white', join(logos, 'full-logo-white.svg'), 'inferx:brand')
// The white mark is the clipped group of the white full logo, on its own.
const whiteLogo = read(join(logos, 'full-logo-white.svg'))
const markPath = /<g clip-path[^>]*>\s*(<path[^>]*>)/.exec(whiteLogo)?.[1]
const clip = /<rect width="([\d.]+)" height="([\d.]+)" fill="white" transform="translate\(([\d.]+) ([\d.]+)\)"/.exec(
  whiteLogo,
)
if (!markPath || !clip) throw new Error('the white full logo no longer has the expected mark')
const [, w, h, x, y] = clip
writeFileSync(
  join(out, 'brands/architect/white.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}">${markPath}</svg>\n`,
)
brands.architect.variants.white = 'brands/architect/white.svg'

const SUFFIX = /^(.*?)-(text-color|text-cn|brand-color|color|text|brand)$/
const lobeSource = `@lobehub/icons-static-svg@${version(lobe)}`
for (const file of readdirSync(join(lobe, 'icons')).sort()) {
  const stem = basename(file, '.svg')
  const [, id = stem, variant = 'mono'] = SUFFIX.exec(stem) ?? []
  const from = join(lobe, 'icons', file)
  addBrand(id, variant, from, lobeSource)
  if (variant === 'mono') brands[id].name = /<title>([^<]*)<\/title>/.exec(read(from))?.[1] ?? id
}

const extraDirs = [
  ...['models', 'harness', 'observability', 'providers', 'cloud'].map((d) => [
    join(inferx, 'gui/packages/ui/public/assets', d),
    `inferx:${d}`,
  ]),
  [join(spot, 'gui/apps/web/src/templates/logos'), 'compute-spot:templates'],
  [join(spot, 'gui/apps/web/src/models/creators'), 'compute-spot:creators'],
]
const lobeIds = new Map(Object.keys(brands).map((id) => [norm(id), id]))
for (const [dir, source] of extraDirs) {
  for (const file of readdirSync(dir).sort()) {
    const ext = extname(file).toLowerCase()
    if (!['.svg', '.png', '.jpg', '.webp'].includes(ext)) continue
    const id = basename(file, extname(file)).toLowerCase()
    if (lobeIds.has(norm(id))) continue
    const from = join(dir, file)
    if (ext === '.webp') {
      const png = join(out, `${id}.png`)
      execFileSync('sips', ['-s', 'format', 'png', from, '--out', png], { stdio: 'ignore' })
      addBrand(id, 'color', png, source)
      rmSync(png)
    } else addBrand(id, 'color', from, source)
  }
}

// --- generic glyphs for things that have no logo ---
const GLYPHS = {
  model: 'brain',
  gpu: 'gpu',
  cpu: 'cpu',
  sandbox: 'container',
  provider: 'server',
  gateway: 'route',
  agent: 'bot',
  token: 'coins',
  auction: 'gavel',
  latency: 'timer',
  throughput: 'gauge',
  health: 'activity',
  'api-key': 'key-round',
  cloud: 'cloud',
  storage: 'database',
  terminal: 'terminal',
  stream: 'zap',
  project: 'folder-git-2',
  text: 'file-text',
  image: 'image',
  video: 'video',
  speech: 'audio-lines',
  transcription: 'mic',
  embedding: 'binary',
  decision: 'split',
  sound: 'music',
}
const glyphs = {}
for (const [id, name] of Object.entries(GLYPHS)) {
  cpSync(join(lucide, 'icons', `${name}.svg`), join(out, 'glyphs', `${id}.svg`))
  glyphs[id] = `glyphs/${id}.svg`
}

for (const file of readdirSync(join(kit, 'assets/icons')).sort()) {
  const id = `architect-${basename(file, '.svg')}`
  writeFileSync(
    join(out, 'glyphs', `${id}.svg`),
    read(join(kit, 'assets/icons', file)).replace(/stroke="#[0-9A-Fa-f]{6}"/, 'stroke="currentColor"'),
  )
  glyphs[id] = `glyphs/${id}.svg`
}
// --- directory: organizations, projects, sandboxes, GPUs from the Data Hub ---
const logoDir = join(hub, 'apps/web/public/logos')
const logoSources = JSON.parse(read(join(logoDir, 'sources.json')))

// The name of a record is not always the id of its artwork.
const BRAND_ALIAS = {
  'allen-institute-for-ai': 'ai2',
  'mistral-ai': 'mistral',
  'moonshot-ai': 'moonshot',
  'black-forest-labs': 'bfl',
  'z-ai': 'zai',
  'alibaba-qwen': 'qwen',
  'ai21-labs': 'ai21',
  'stability-ai': 'stability',
  'together-ai': 'together',
  'fireworks-ai': 'fireworks',
  'nous-research': 'nousresearch',
  '01-ai': 'zeroone',
  aws: 'aws',
}
const brandByNorm = new Map(Object.keys(brands).map((id) => [norm(id), id]))
const brandFor = (slug, name) => BRAND_ALIAS[slug] ?? brandByNorm.get(norm(slug)) ?? brandByNorm.get(norm(name)) ?? null

const organizations = []
const projects = []
const gpuNames = new Set()
const hubOrgs = readdirSync(join(hub, 'data/organizations'))
  .sort()
  .map((file) => parse(read(join(hub, 'data/organizations', file))))
const all = companies(hubOrgs)

/** Writes the artwork of `from` as directory/<id>, or returns null. */
function raster(id, from) {
  if (!from || !existsSync(from)) return null
  const ext = extname(from).toLowerCase()
  // SwiftUI cannot draw an SVG or WebP file at run time, so both become PNG.
  const target = `directory/${id}${ext === '.jpg' ? '.jpg' : '.png'}`
  const dest = join(out, target)
  if (ext === '.png' || ext === '.jpg') cpSync(from, dest)
  else {
    try {
      if (ext === '.svg') {
        const fixed = join(root, '.build/logo.svg')
        writeFileSync(fixed, forCoreSvg(read(from)))
        execFileSync(join(root, '.build/rasterize'), [fixed, dest])
      } else execFileSync('sips', ['-s', 'format', 'png', from, '--out', dest], { stdio: 'ignore' })
    } catch {
      console.warn(`cannot convert the logo of ${id}`)
    }
  }
  return existsSync(dest) ? target : null
}

// --- vector marks for companies that LobeHub does not have ---
const registrable = (domain) => domain?.split('.').slice(-2).join('.')
const simpleByName = new Map(Object.values(simple).map((i) => [norm(i.title), i]))
const addVector = (id, name, source, files) => {
  mkdirSync(join(out, 'brands', id), { recursive: true })
  brands[id] = { name, source, variants: {} }
  for (const [variant, svg] of Object.entries(files)) {
    const rel = `brands/${id}/${variant}.svg`
    writeFileSync(join(out, rel), svg)
    brands[id].variants[variant] = rel
  }
}
function ownVector(company) {
  const modelsdev = company.modelsdev && join(root, 'vendor/modelsdev', `${company.modelsdev}.svg`)
  if (modelsdev && existsSync(modelsdev) && safeSvg(read(modelsdev))) {
    addVector(company.id, company.name, 'models.dev', { mono: read(modelsdev) })
    return company.id
  }
  // simple-icons holds many unrelated brands with the same name, so the site
  // of the icon must be the site of the company.
  const icon = simpleByName.get(norm(company.name))
  if (icon && company.domain && registrable(domainOf(icon.source)) === registrable(company.domain)) {
    const draw = (fill) => icon.svg.replace('<svg ', `<svg fill="${fill}" `)
    addVector(company.id, company.name, `simple-icons@${version(join(root, 'node_modules/simple-icons'))}`, {
      mono: draw('currentColor'),
      color: draw(`#${icon.hex}`),
    })
    return company.id
  }
  return null
}

// Companies whose name is also the name of another company's artwork.
const NOT_THAT_BRAND = new Set([
  'flux',
  'foundry',
  'render',
  'beam',
  'golem',
  'kernel',
  'steel',
  'lifo',
  'ori',
  'radiant',
  'positron',
])
const webDir = join(root, 'vendor/web')
const webSources = JSON.parse(read(join(webDir, 'sources.json')))
for (const company of all) {
  const hubFile = company.hubLogo && join(logoDir, basename(company.hubLogo))
  const own = webSources[company.id]
  const fromHub = hubFile && existsSync(hubFile)
  const logo = raster(company.id, fromHub ? hubFile : own && join(webDir, own.file))
  const matched = NOT_THAT_BRAND.has(company.id) ? null : brandFor(company.id, company.name)
  organizations.push({
    id: company.id,
    name: company.name,
    categories: company.categories,
    kinds: company.kinds,
    website: company.url,
    brand: matched ?? ownVector(company),
    logo,
    logoSource: logo ? ((fromHub ? logoSources[company.id]?.source : own?.source) ?? null) : null,
  })
}
organizations.sort((a, b) => a.id.localeCompare(b.id))

const byId = new Map(organizations.map((o) => [o.id, o]))
for (const org of hubOrgs) {
  const entry = byId.get(org.slug)
  for (const product of org.products ?? []) {
    if (product.type === 'oss_project') {
      projects.push({
        id: product.slug,
        name: product.name,
        organization: org.slug,
        github: product.github ?? null,
        brand: brandFor(product.slug, product.name) ?? entry?.brand ?? null,
        logo: entry?.logo ?? null,
      })
    }
    if (product.type === 'hardware' && product.listings) gpuNames.add(product.name)
  }
}

// --- model families ---
const byDomain = new Map()
for (const o of organizations) {
  const d = domainOf(o.website)
  if (d && (!byDomain.has(d) || o.logo)) byDomain.set(d, o)
}
const modelFamilies = Object.entries(parse(read(join(root, 'data/model-families.yaml')))).flatMap(([modality, rows]) =>
  rows.map((row) => {
    const [id, name, domain, brand] = row.split('|').map((s) => s.trim())
    if (brand && !brands[brand]) throw new Error(`model family ${id}: no brand ${brand}`)
    const maker = byDomain.get(domainOf(domain))
    return { id, name, modality, maker: maker?.id ?? null, brand: brand ?? null }
  }),
)

for (const line of read(join(hub, 'data/archive/market_listings.jsonl')).split('\n')) {
  if (!line) continue
  const gpu = JSON.parse(line).gpu_type
  if (gpu) gpuNames.add(gpu)
}
const gpus = new Map()
for (const raw of gpuNames) {
  const name = raw
    .replace(/^(NVIDIA|AMD|Intel)\s+/i, '')
    .replace(/\s+\d+\s?GB.*$/i, '')
    .trim()
  const vendor = /^(AMD|MI\d|Instinct|Radeon)/i.test(raw)
    ? 'amd'
    : /gaudi|^intel/i.test(raw)
      ? 'intel'
      : /tpu|^google/i.test(raw)
        ? 'google'
        : /trainium|inferentia/i.test(raw)
          ? 'aws'
          : 'nvidia'
  const id = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  if (id) gpus.set(id, { id, name, vendor, brand: brands[vendor] ? vendor : null })
}

// --- models and creators from Architect Inference ---
const marks = join(inferx, 'gui/packages/app/src/exchange/marks')
const block = (text, name) => {
  const start = text.indexOf(`const ${name}`)
  return text.slice(start, text.indexOf('\n}\n', start))
}
const creators = {}
for (const [, key, quoted, name, icon] of block(read(join(marks, 'creators.ts')), 'CREATORS')
  .matchAll(/^\s+(?:'([^']+)'|([\w]+)):\s*\{ name: '([^']+)', icon: '([^']+)' \}/gm)
  .map((m) => [m[0], m[1] ?? m[2], !!m[1], m[3], m[4]])) {
  creators[key ?? quoted] = { name, brand: brandByNorm.get(norm(icon)) ?? null }
}
const families = Object.fromEntries(
  [...block(read(join(marks, 'modelArt.ts')), 'ICON_BY_FAMILY').matchAll(/^\s+(\w+): '([^']+)',/gm)].map(
    ([, family, icon]) => [family, brandByNorm.get(norm(icon)) ?? null],
  ),
)

// Families that the Inference app does not map yet.
const MORE_FAMILIES = {
  abliterated: null,
  o: 'openai',
  text: null,
  wan: 'alibaba',
  tongyi: 'alibaba',
  happyhorse: 'alibaba',
  seedance: 'bytedance',
  skylark: 'bytedance',
  step: 'stepfun',
  voyage: 'voyage',
  voxtral: 'mistral',
  embed: 'cohere',
  pixverse: 'pixverse',
  perplexity: 'perplexity',
  solar: 'upstage',
  muse: 'meta',
  relace: 'relace',
  wizardlm: 'microsoft',
  venice: 'venice',
  diffusiongemma: 'gemma',
  scribe: 'elevenlabs',
  nvidia: 'nvidia',
}
for (const [family, id] of Object.entries(MORE_FAMILIES)) {
  if (id && brands[id]) families[family] ??= id
}
// Names whose first word alone does not say who made the model.
const PREFIXES = [
  ['text-embedding-ada', 'openai'],
  ['text-embedding-3', 'openai'],
  ['text-multilingual-embedding', 'google'],
  ['text-embedding-v', 'alibaba'],
  ['z-image', 'zai'],
]

const snapshot = join(root, 'catalog/models.snapshot.json')
let served
if (process.argv.includes('--refresh-models') || !existsSync(snapshot)) {
  // A public route that needs no credential.
  const res = await fetch('https://router.inference.ai.exchange/v1/models')
  if (!res.ok) throw new Error(`model list: HTTP ${res.status}`)
  served = (await res.json()).data
    .filter((m) => m.match_type === 'exact')
    .map((m) => ({ id: m.id, modality: m.modality }))
  mkdirSync(dirname(snapshot), { recursive: true })
  writeFileSync(snapshot, `${JSON.stringify(served, null, 1)}\n`)
} else served = JSON.parse(read(snapshot))

const models = served.map(({ id, modality }) => {
  const [prefix, name] = id.includes('/') ? id.split('/', 2) : [null, id]
  const family = /^[a-z]+/.exec(name.toLowerCase())?.[0]
  const creator = prefix && creators[prefix.toLowerCase()]
  const exact = PREFIXES.find(([p]) => name.toLowerCase().startsWith(p))?.[1]
  return { id, modality, brand: exact || (family && families[family]) || creator?.brand || null }
})

const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))
const catalog = {
  sources: {
    lobehub: lobeSource,
    modelsdev: 'https://models.dev/logos (MIT)',
    lucide: `lucide-static@${version(lucide)}`,
    'compute-hub': commit(hub),
    inferx: commit(inferx),
    'compute-spot': commit(spot),
  },
  categories: CATEGORIES,
  brands: sorted(brands),
  glyphs,
  modelFamilies,
  creators: sorted(creators),
  families: sorted(families),
  organizations,
  projects: projects.sort((a, b) => a.id.localeCompare(b.id)),
  gpus: [...gpus.values()].sort((a, b) => a.id.localeCompare(b.id)),
  models,
}
applyContributions(catalog)
// Sources may have new artwork under an old name, so convert every logo again.
rmSync(join(root, 'packages/react/assets/directory'), { recursive: true, force: true })
writeFileSync(join(root, 'catalog/catalog.json'), `${JSON.stringify(catalog, null, 1)}\n`)

console.log({
  brands: Object.keys(brands).length,
  brandFiles: Object.values(brands).reduce((n, b) => n + Object.keys(b.variants).length, 0),
  glyphs: Object.keys(glyphs).length,
  organizations: organizations.length,
  logos: organizations.filter((o) => o.logo).length,
  orgsWithBrand: organizations.filter((o) => o.brand).length,
  modelFamilies: modelFamilies.length,
  familiesWithoutArt: modelFamilies
    .filter((f) => !f.brand && !byId.get(f.maker)?.logo && !byId.get(f.maker)?.brand)
    .map((f) => f.id),
  categories: Object.fromEntries(
    Object.keys(CATEGORIES).map((c) => {
      const list = organizations.filter((o) => o.categories.includes(c))
      return [
        c,
        `${list.filter((o) => o.logo || o.brand).length}/${list.length}, ${list.filter((o) => o.brand).length} vector`,
      ]
    }),
  ),
  projects: projects.length,
  gpus: gpus.size,
  creators: Object.keys(creators).length,
  models: models.length,
  modelsWithBrand: models.filter((m) => m.brand).length,
})
