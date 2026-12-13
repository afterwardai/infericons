// Writes preview/: a searchable gallery with copy-ready React, SwiftUI and SVG.
import { copyFileSync, cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { resolveInfericon } from '../packages/react/dist/infericon.js'
import { icons } from '../packages/react/dist/registry.js'

const at = (p) => new URL(p, import.meta.url)
const read = (p) => readFileSync(at(p), 'utf8')
const catalog = JSON.parse(read('../catalog/catalog.json'))

// Swift case names come from the generated file, so they cannot drift.
const cases = (source) => Object.fromEntries([...source.matchAll(/case `(\w+)` = "([^"]+)"/g)].map((m) => [m[2], m[1]]))
const ids = read('../swift/Sources/Infericons/Generated/Ids.swift')
const [brandIds, glyphIds] = ids.split('enum InferenceGlyph').map(cases)
const swiftVariants = read('../swift/Sources/Infericons/Infericons.swift').match(
  /enum IconVariant[^{]*\{([\s\S]*?)\n\}/,
)[1]
const variantCase = {}
for (const line of swiftVariants.matchAll(/^\s*case (.+)$/gm)) {
  for (const part of line[1].split(',')) {
    const [name, raw] = part.split('=').map((s) => s.trim().replace(/["`]/g, ''))
    variantCase[raw ?? name] = name
  }
}

// An SVG that draws only in dark ink would vanish on a dark tile.
const darkOnly = (markup) => {
  const colors = [...markup.matchAll(/(?:fill|stroke|stop-color)="#([0-9a-f]{3}|[0-9a-f]{6})"/gi)].map((m) => {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  })
  return colors.length > 0 && !markup.includes('currentColor') && Math.max(...colors) < 90
}

const art = {}
for (const [key, Icon] of Object.entries(icons)) {
  // The prefix keeps gradient ids of two icons apart on one page.
  const html = renderToStaticMarkup(createElement(Icon, { size: '100%' }), {
    identifierPrefix: key.replace(/\W/g, '_'),
  })
    .replace(/<link[^>]*>/g, '')
    .replace(/src="file:[^"]*\/assets\//g, 'src="react-assets/')
  const [id, variant] = key.split('/')
  const glyph = id === 'glyph'
  const plate =
    /white$/.test(variant) && !glyph
      ? 'on-dark'
      : variant === 'full' || html.startsWith('<img') || darkOnly(html)
        ? 'on-light'
        : ''
  art[key] = {
    html,
    plate,
    react: `import { NAME } from 'infericons'\n\n<NAME size={32} />`,
    swift: glyph
      ? `import Infericons\n\nInferenceGlyph.${glyphIds[variant]}.image`
      : `import Infericons\n\nBrandIcon(.${brandIds[id]}, variant: .${variantCase[variant]}, size: 32)`,
  }
}
// The export name of each icon is the one in the registry source.
const registry = read('../packages/react/src/registry.ts')
for (const m of registry.matchAll(/^\s+"([^"]+)": (\w+),$/gm))
  art[m[1]].react = art[m[1]].react.replaceAll('NAME', m[2])

const ORDER = ['color', 'mono', 'full', 'full-white', 'white', 'text', 'text-color', 'text-cn', 'brand-color', 'brand']
const keysOf = (brand) =>
  brand ? ORDER.filter((v) => catalog.brands[brand].variants[v]).map((v) => `${brand}/${v}`) : []
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

const entries = []
const byName = new Map()
const used = new Set()
const byId = new Map(catalog.organizations.map((o) => [o.id, o]))
for (const o of catalog.organizations) {
  if (o.brand) used.add(o.brand)
  const entry = {
    id: o.id,
    name: o.name,
    kinds: o.categories.length ? o.categories : ['other'],
    keys: keysOf(o.brand),
    logo: o.logo,
    company: o.id,
    terms: `${o.name} ${o.id} ${o.brand ?? ''}`,
  }
  if (!entry.keys.length && !entry.logo) continue
  entries.push(entry)
  byName.set(norm(o.name), entry)
}
for (const f of catalog.modelFamilies) {
  const maker = byId.get(f.maker)
  const brand = f.brand ?? maker?.brand
  const entry = {
    id: `model-${f.id}`,
    name: f.name,
    kinds: ['model'],
    keys: keysOf(brand),
    logo: f.brand ? null : maker?.logo,
    company: f.brand ? null : maker?.id,
    terms: `${f.name} ${f.id} ${maker?.name ?? ''} ${f.modality}`,
    note: maker ? `by ${maker.name}` : '',
  }
  if (!entry.keys.length && !entry.logo) continue
  // A company and its model family of the same name are one card.
  const same = byName.get(norm(f.name))
  if (same) {
    same.kinds = [...same.kinds.filter((k) => k !== 'other'), 'model']
    same.terms += ` ${f.modality} ${f.id}`
  } else {
    entries.push(entry)
    byName.set(norm(f.name), entry)
  }
}
const gpuVendors = new Set(catalog.gpus.map((g) => g.brand))
for (const [id, b] of Object.entries(catalog.brands)) {
  if (used.has(id)) continue
  const same = byName.get(norm(b.name))
  if (same) {
    if (keysOf(id).length > same.keys.length) same.keys = keysOf(id)
  } else
    entries.push({
      id: `brand-${id}`,
      name: b.name,
      kinds: [gpuVendors.has(id) ? 'gpu-company' : 'other'],
      keys: keysOf(id),
      terms: `${b.name} ${id}`,
    })
}
for (const id of Object.keys(catalog.glyphs)) {
  const name = id.replace(/^architect-/, '')
  entries.push({ id: `glyph-${id}`, name, kinds: ['glyph'], keys: [`glyph/${id}`], terms: `${id} icon glyph` })
}

for (const e of entries) {
  if (!e.company) continue
  e.category = byId.get(e.company)?.categories[0]
  // False when the company also has a vector mark, which Infericon would draw.
  e.rasterById = resolveInfericon(e.company) === `logo/${e.company}`
}

// `<Infericon id>` is shorter, wherever the id gives this very icon.
for (const key of Object.keys(art)) {
  const [group, name] = key.split('/')
  const id = group === 'glyph' ? name : group
  const variant = group === 'glyph' || resolveInfericon(id) === key ? '' : ` variant="${name}"`
  if (resolveInfericon(id, group === 'glyph' || !variant ? undefined : name) !== key) continue
  art[key].react = `import { Infericon } from 'infericons'\n\n<Infericon id="${id}"${variant} size={32} />`
}

// A GPU name such as H100 finds the company that makes it.
for (const gpu of catalog.gpus) {
  const maker = entries.find((e) => e.kinds[0] !== 'model' && gpu.brand && e.keys[0]?.startsWith(`${gpu.brand}/`))
  if (!maker) continue
  maker.gpus ??= []
  maker.gpus.push(gpu.name, gpu.id)
}

// The names people look for most come first.
const FIRST = [
  'architect',
  'openai',
  'model-claude',
  'anthropic',
  'google',
  'model-gemini',
  'meta',
  'model-llama',
  'mistral',
  'deepseek',
  'qwen',
  'xai',
  'nvidia',
  'amazon',
  'microsoft',
  'cohere',
  'groq',
  'together',
  'fireworks',
  'openrouter',
  'cerebras',
  'huggingface',
  'moonshot-ai',
  'minimax',
]
const rank = (e) => {
  const i = FIRST.findIndex(
    (f) =>
      e.id === f ||
      e.id === `brand-${f}` ||
      (!f.startsWith('model-') && e.keys[0]?.startsWith(`${f}/`) && e.kinds[0] !== 'model'),
  )
  return i < 0 ? FIRST.length : i
}
entries.sort(
  (a, b) => (a.kinds[0] === 'glyph') - (b.kinds[0] === 'glyph') || rank(a) - rank(b) || a.name.localeCompare(b.name),
)

const kinds = { all: 'All', model: 'Models', ...catalog.categories, glyph: 'Icons', other: 'More' }

mkdirSync(at('../preview/'), { recursive: true })
writeFileSync(
  at('../preview/data.js'),
  `window.GALLERY=${JSON.stringify({ kinds, entries, art, totals: { icons: Object.keys(art).length, logos: catalog.organizations.filter((o) => o.logo).length } })}`,
)
for (const f of ['index.html', 'gallery.css', 'gallery.js']) copyFileSync(at(`./gallery/${f}`), at(`../preview/${f}`))
for (const f of ['mark.svg', 'icons/favicon.ico', 'icons/apple-touch-icon.png'])
  copyFileSync(at(`../brand/${f}`), at(`../preview/${f.split('/').pop()}`))
// Everything the page shows lives under preview/, so any static host can serve it.
cpSync(at('../assets/directory'), at('../preview/assets/directory'), { recursive: true })
cpSync(at('../packages/react/assets'), at('../preview/react-assets'), {
  recursive: true,
  filter: (p) => !p.endsWith('/directory'),
})
console.log(`wrote preview/: ${entries.length} entries`)
