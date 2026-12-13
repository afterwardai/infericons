// Writes the React and Swift packages from catalog/catalog.json and assets/.
// Needs `cwebp` (brew install webp) for the small logos of the React package.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { forCoreSvg } from './coresvg.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const assets = join(root, 'assets')
const catalog = JSON.parse(readFileSync(join(root, 'catalog/catalog.json'), 'utf8'))

const reactSrc = join(root, 'packages/react/src')
const reactAssets = join(root, 'packages/react/assets')
const swift = join(root, 'swift/Sources')
const xc = join(swift, 'Infericons/Resources/Icons.xcassets')
const swiftDirectory = join(swift, 'InfericonsDirectory/Resources')
for (const d of [
  join(reactSrc, 'icons'),
  join(reactSrc, 'sets'),
  join(reactSrc, 'logos'),
  xc,
  swiftDirectory,
  join(swift, 'Infericons/Generated'),
]) {
  rmSync(d, { recursive: true, force: true })
  mkdirSync(d, { recursive: true })
}
// Converted logos stay, so another version of cwebp does not rewrite them all.
mkdirSync(join(reactAssets, 'directory'), { recursive: true })
for (const f of readdirSync(reactAssets)) if (f !== 'directory') rmSync(join(reactAssets, f), { recursive: true })
const write = (p, text) => {
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const json = (v) => JSON.stringify(v)

// --- SVG helpers ---
function parseSvg(path) {
  const text = readFileSync(path, 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\?xml[^>]*>/, '')
  const [, attrText, inner] = /<svg\b([^>]*)>([\s\S]*)<\/svg>/.exec(text) ?? []
  if (inner === undefined) throw new Error(`not an SVG: ${path}`)
  // The markup goes into the page, so refuse anything that can run or fetch.
  if (/<script|<foreignObject|\son\w+=|(href|url\()\s*=?\s*["']?\s*(https?:|javascript:|\/\/)/i.test(inner)) {
    throw new Error(`unsafe SVG: ${path}`)
  }
  const attrs = Object.fromEntries([...attrText.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]))
  const viewBox = attrs.viewBox ?? `0 0 ${parseFloat(attrs.width)} ${parseFloat(attrs.height)}`
  const root = {}
  for (const k of ['fill', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) {
    if (attrs[k]) root[k.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = attrs[k]
  }
  return { viewBox, root, inner: inner.replace(/<title>[\s\S]*?<\/title>/g, '').trim() }
}

const pascal = (s) =>
  s.replace(/[^A-Za-z0-9]+(\w)?/g, (_, c) => c?.toUpperCase() ?? '').replace(/^\w/, (c) => c.toUpperCase())
const VARIANT_SUFFIX = {
  mono: '',
  color: 'Color',
  text: 'Text',
  'text-cn': 'TextCn',
  brand: 'Brand',
  'brand-color': 'BrandColor',
  'text-color': 'TextColor',
  white: 'White',
  full: 'Full',
  'full-white': 'FullWhite',
}

// --- collect every icon once ---
const icons = [] // { key, group, id, variant, title, file }
for (const [id, brand] of Object.entries(catalog.brands)) {
  for (const [variant, file] of Object.entries(brand.variants)) {
    icons.push({ key: `${id}/${variant}`, group: 'brand', id, variant, title: brand.name, file })
  }
}
for (const [id, file] of Object.entries(catalog.glyphs)) {
  icons.push({ key: `glyph/${id}`, group: 'glyph', id, variant: 'mono', title: id, file })
}

// --- React ---
const taken = new Set()
const exportsList = []
const registry = []
for (const icon of icons) {
  let name = icon.group === 'glyph' ? `${pascal(icon.id)}Glyph` : pascal(icon.id) + VARIANT_SUFFIX[icon.variant]
  if (/^\d/.test(name)) name = `Icon${name}`
  while (taken.has(name.toLowerCase())) name += 'Alt'
  taken.add(name.toLowerCase())
  icon.name = name
  const moduleName = `icons/${name}`
  if (extname(icon.file) === '.svg') {
    const svg = parseSvg(join(assets, icon.file))
    write(
      join(reactSrc, `${moduleName}.ts`),
      `import { createIcon } from '../createIcon'\n\nexport const ${name} = createIcon(${json(icon.title)}, ${json(svg.viewBox)}, ${json(svg.root)}, ${json(svg.inner)})\n`,
    )
  } else {
    const fileName = `${name}${extname(icon.file)}`
    cpSync(join(assets, icon.file), join(reactAssets, fileName))
    write(
      join(reactSrc, `${moduleName}.ts`),
      `import { createImageIcon } from '../createIcon'\n\nexport const ${name} = createImageIcon(${json(icon.title)}, new URL('../../assets/${fileName}', import.meta.url).href)\n`,
    )
  }
  exportsList.push(`export { ${name} } from './${moduleName}.js'`)
  registry.push({ key: icon.key, name })
}
// NodeNext needs the .js suffix on relative imports.
for (const { name } of registry) {
  const p = join(reactSrc, `icons/${name}.ts`)
  write(p, readFileSync(p, 'utf8').replace("'../createIcon'", "'../createIcon.js'"))
}
write(
  join(reactSrc, 'index.ts'),
  `${[
    `export type { IconProps } from './createIcon.js'`,
    `export { Infericon, type InfericonId, type InfericonProps, resolveInfericon } from './infericon.js'`,
    ...exportsList,
  ].join('\n')}\n`,
)
write(
  join(reactSrc, 'registry.ts'),
  [
    `// Imports every icon. Import single icons from 'infericons' to keep a bundle small.`,
    `import { createElement, type ReactElement } from 'react'`,
    `import type { IconProps } from './createIcon.js'`,
    ...registry.map((r) => `import { ${r.name} } from './icons/${r.name}.js'`),
    ``,
    `export const icons = {`,
    ...registry.map((r) => `  ${json(r.key)}: ${r.name},`),
    `} as const`,
    ``,
    `export type IconKey = keyof typeof icons`,
    ``,
    `const byKey: Record<string, (props: IconProps) => ReactElement> = icons`,
    ``,
    `/** Falls back from the asked variant to color, then mono. */`,
    `export function findIcon(id: string, variant = 'color') {`,
    `  return byKey[\`\${id}/\${variant}\`] ?? byKey[\`\${id}/color\`] ?? byKey[\`\${id}/mono\`] ?? null`,
    `}`,
    ``,
    `export function InferenceIcon({ id, variant, ...props }: IconProps & { id: string; variant?: string }) {`,
    `  const Icon = findIcon(id, variant)`,
    `  return Icon ? createElement(Icon, props) : null`,
    `}`,
    ``,
  ].join('\n'),
)

const slim = (list, keys) => list.map((e) => Object.fromEntries(keys.map((k) => [k, e[k]])))
const data = {
  brands: Object.fromEntries(
    Object.entries(catalog.brands).map(([id, b]) => [id, { name: b.name, variants: Object.keys(b.variants) }]),
  ),
  creators: catalog.creators,
  families: catalog.families,
  organizations: slim(catalog.organizations, ['id', 'name', 'categories', 'kinds', 'website', 'brand']),
  projects: slim(catalog.projects, ['id', 'name', 'organization', 'github', 'brand']),
  gpus: catalog.gpus,
  models: catalog.models,
  categories: catalog.categories,
  modelFamilies: catalog.modelFamilies,
}
write(
  join(reactSrc, 'catalog.ts'),
  `// Generated. Names and ids only, no artwork.
export interface Brand { name: string; variants: string[] }
export type Category = ${Object.keys(catalog.categories)
    .map((c) => `'${c}'`)
    .join(' | ')}
export interface ModelFamily { id: string; name: string; modality: string; maker: string | null; brand: string | null }
export interface Organization { id: string; name: string; categories: Category[]; kinds: string[]; website: string | null; brand: string | null }
export interface Project { id: string; name: string; organization: string; github: string | null; brand: string | null }
export interface Gpu { id: string; name: string; vendor: string; brand: string | null }
export interface Model { id: string; modality: string; brand: string | null }
${Object.entries({
  brands: 'Record<string, Brand>',
  creators: 'Record<string, { name: string; brand: string | null }>',
  families: 'Record<string, string | null>',
  organizations: 'Organization[]',
  projects: 'Project[]',
  gpus: 'Gpu[]',
  models: 'Model[]',
  categories: 'Record<Category, string>',
  modelFamilies: 'ModelFamily[]',
})
  .map(([k, t]) => `export const ${k}: ${t} = /* @__PURE__ */ JSON.parse(${json(json(data[k]))})`)
  .join('\n')}

export const companiesIn = (category: Category): Organization[] =>
  organizations.filter((o) => o.categories.includes(category))

const byModel = /* @__PURE__ */ new Map(/* @__PURE__ */ models.map((m) => [m.id.toLowerCase(), m.brand]))

/** The brand id for a model name such as \`claude-sonnet-5-5\` or \`meta-llama/llama-4\`. */
export function brandForModel(model: string): string | null {
  const full = model.trim().toLowerCase()
  const known = byModel.get(full)
  if (known) return known
  const slash = full.indexOf('/')
  const family = /^[a-z]+/.exec(full.slice(slash + 1))?.[0]
  return (family && families[family]) || (slash > 0 ? creators[full.slice(0, slash)]?.brand : null) || null
}
`,
)

const logos = catalog.organizations.filter((o) => o.logo)
const webp = (o) => o.logo.replace(/\.\w+$/, '.webp')
for (const o of logos) {
  // 128 px WebP is sharp up to 64 px on a 2x screen, at about a sixth of the bytes.
  if (!existsSync(join(reactAssets, webp(o)))) {
    execFileSync('cwebp', [
      '-quiet',
      '-q',
      '85',
      '-resize',
      '128',
      '0',
      join(assets, o.logo),
      '-o',
      join(reactAssets, webp(o)),
    ])
  }
  cpSync(join(assets, o.logo), join(swiftDirectory, o.logo.replace('directory/', '')), { recursive: true })
}
write(
  join(reactSrc, 'directory.ts'),
  `// Generated. Raster logos of the Data Hub directory, one URL per organization.
export const directoryLogos: Record<string, string> = {
${logos.map((o) => `  ${json(o.id)}: new URL('../assets/${webp(o)}', import.meta.url).href,`).join('\n')}
}
`,
)

// --- Swift asset catalog ---
write(
  join(reactSrc, 'logo.ts'),
  `// Imports every icon and logo URL. A set such as 'infericons/providers' is smaller.
import { organizations } from './catalog.js'
import { createLogo } from './createLogo.js'
import { directoryLogos } from './directory.js'
import { findIcon } from './registry.js'

const brandOf = /* @__PURE__ */ new Map(/* @__PURE__ */ organizations.map((o) => [o.id, o.brand]))

export const CompanyLogo = /* @__PURE__ */ createLogo(
  (id) => {
    const brand = brandOf.get(id)
    return brand ? findIcon(brand) : null
  },
  (id) => directoryLogos[id],
)
`,
)

// --- one entry point per set, holding only that set's artwork ---
const nameOf = new Map(registry.map((r) => [r.key, r.name]))
const bestIcon = (brand) => nameOf.get(`${brand}/color`) ?? nameOf.get(`${brand}/mono`)
const iconTable = (brandIds) => {
  const used = [...new Set(brandIds)].filter(bestIcon).sort()
  return {
    imports: used.map((b) => `import { ${bestIcon(b)} } from '../icons/${bestIcon(b)}.js'`).join('\n'),
    table: `const icons: Record<string, (props: IconProps) => ReactElement> = {\n${used.map((b) => `  ${json(b)}: ${bestIcon(b)},`).join('\n')}\n}`,
  }
}
const SET_HEADER = `// Generated.
import type { ReactElement } from 'react'
import type { IconProps } from '../createIcon.js'
import { createLogo } from '../createLogo.js'`
const writeSet = (file, component, entries) => {
  const brandIds = entries.map((e) => e.brand).filter(Boolean)
  const { imports, table } = iconTable(brandIds)
  const brandById = Object.fromEntries(entries.filter((e) => e.brand && bestIcon(e.brand)).map((e) => [e.id, e.brand]))
  const raster = entries.filter((e) => e.logo && !brandById[e.id])
  write(
    join(reactSrc, `sets/${file}.ts`),
    `${SET_HEADER}
${imports}

${table}
const brandOf: Record<string, string> = ${json(brandById)}
const images: Record<string, string> = {
${raster.map((o) => `  ${json(o.id)}: new URL('../../assets/${webp(o)}', import.meta.url).href,`).join('\n')}
}

export const ids: readonly string[] = ${json(entries.filter((e) => brandById[e.id] || e.logo).map((e) => e.id))}

export const ${component} = /* @__PURE__ */ createLogo(
  (id) => icons[brandOf[id] ?? ''],
  (id) => images[id],
)
`,
  )
}

const wanted = new Set(logos.map((o) => webp(o).replace('directory/', '')))
for (const f of readdirSync(join(reactAssets, 'directory')))
  if (!wanted.has(f)) rmSync(join(reactAssets, 'directory', f))

const SETS = {
  lab: ['labs', 'LabLogo'],
  'inference-provider': ['providers', 'ProviderLogo'],
  gateway: ['gateways', 'GatewayLogo'],
  neocloud: ['neoclouds', 'NeocloudLogo'],
  hyperscaler: ['hyperscalers', 'HyperscalerLogo'],
  'gpu-provider': ['gpu-providers', 'GpuProviderLogo'],
  'gpu-company': ['gpu-companies', 'GpuCompanyLogo'],
  sandbox: ['sandboxes', 'SandboxLogo'],
}
for (const category of Object.keys(catalog.categories)) {
  if (!SETS[category]) throw new Error(`no entry point for category ${category}`)
  writeSet(
    ...SETS[category],
    catalog.organizations.filter((o) => o.categories.includes(category)),
  )
}
writeSet('gpus', 'GpuLogo', catalog.gpus)

// Models resolve by name the same way brandForModel does, without the catalog.
const families = catalog.families
const creators = Object.fromEntries(
  Object.entries(catalog.creators)
    .filter(([, c]) => c.brand)
    .map(([id, c]) => [id, c.brand]),
)
const byFamily = Object.fromEntries(catalog.modelFamilies.filter((f) => f.brand).map((f) => [f.id, f.brand]))
const familyOf = (id) => /^[a-z]+/.exec(id.slice(id.indexOf('/') + 1))?.[0]
// Only the names that the family or creator rule gets wrong need a row.
const exceptions = Object.fromEntries(
  catalog.models
    .filter((m) => m.brand)
    .map((m) => [m.id.toLowerCase(), m.brand])
    .filter(
      ([id, brand]) => brand !== (families[familyOf(id)] || (id.includes('/') ? creators[id.split('/')[0]] : null)),
    ),
)
{
  const { imports, table } = iconTable(
    [
      ...Object.values(families),
      ...Object.values(creators),
      ...Object.values(byFamily),
      ...Object.values(exceptions),
    ].filter(Boolean),
  )
  write(
    join(reactSrc, 'modelBrand.ts'),
    `// Generated.
const exceptions: Record<string, string> = ${json(exceptions)}
const byFamily: Record<string, string> = ${json(byFamily)}
const families: Record<string, string | null> = ${json(families)}
const creators: Record<string, string> = ${json(creators)}

/** The brand id for a model family or name, such as \`claude\` or \`meta-llama/llama-4\`. */
export function brandForModel(model: string): string | null {
  const full = model.trim().toLowerCase()
  const known = exceptions[full] ?? byFamily[full]
  if (known) return known
  const slash = full.indexOf('/')
  const family = /^[a-z]+/.exec(full.slice(slash + 1))?.[0]
  return (family && families[family]) || (slash > 0 ? creators[full.slice(0, slash)] : null) || null
}
`,
  )
  write(
    join(reactSrc, 'sets/models.ts'),
    `${SET_HEADER}
import { brandForModel } from '../modelBrand.js'
export { brandForModel }
${imports}

${table}
export const ids: readonly string[] = ${json(catalog.modelFamilies.filter((f) => f.brand && bestIcon(f.brand)).map((f) => f.id))}

export const ModelLogo = /* @__PURE__ */ createLogo((id) => icons[brandForModel(id) ?? ''])
`,
  )
}
// --- the Infericon component: one loader for each piece of artwork ---
const rasterOnly = logos.filter((o) => !o.brand)
for (const o of rasterOnly) {
  write(join(reactSrc, `logos/${o.id}.ts`), `export default new URL('../../assets/${webp(o)}', import.meta.url).href\n`)
}
{
  const withBrand = catalog.organizations.filter((o) => o.brand)
  const gpus = catalog.gpus.filter((g) => g.brand)
  const table = (rows) => `{\n${rows.map(([k, v]) => `  ${json(k)}: ${v},`).join('\n')}\n}`
  const known = new Set([
    ...[...withBrand, ...rasterOnly, ...gpus].map((e) => e.id),
    ...Object.keys(catalog.brands),
    ...Object.keys(catalog.glyphs),
  ])
  write(
    join(reactSrc, 'infericonData.ts'),
    `// Generated. Names only: each loader downloads its artwork when called.
export type KnownId =
${[...known]
  .sort()
  .map((id) => `  | ${json(id)}`)
  .join('\n')}

export const brandOfCompany: Record<string, string> = ${table(withBrand.map((o) => [o.id, json(o.brand)]))}

export const brandOfGpu: Record<string, string> = ${table(gpus.map((g) => [g.id, json(g.brand)]))}

export const variantsOfBrand: Record<string, string[]> = ${table(Object.entries(catalog.brands).map(([id, b]) => [id, json(Object.keys(b.variants))]))}

export const iconLoaders: Record<string, () => Promise<object>> = ${table(registry.map((r) => [r.key, `() => import('./icons/${r.name}.js')`]))}

export const logoLoaders: Record<string, () => Promise<{ default: string }>> = ${table(rasterOnly.map((o) => [o.id, `() => import('./logos/${o.id}.js')`]))}
`,
  )
}
write(
  join(reactSrc, 'sets/glyphs.ts'),
  `// Generated.\n${registry
    .filter((r) => r.key.startsWith('glyph/'))
    .map((r) => `export { ${r.name} } from '../icons/${r.name}.js'`)
    .join('\n')}\n`,
)

// --- Swift asset catalog ---
const info = { author: 'xcode', version: 1 }
write(join(xc, 'Contents.json'), json({ info }))
const imageSet = (name, files, properties) =>
  write(join(xc, `${name}.imageset/Contents.json`), JSON.stringify({ images: files, info, properties }, null, 1))

const assetName = (icon) => (icon.group === 'glyph' ? `glyph-${icon.id}` : `${icon.id}-${icon.variant}`)
for (const icon of icons) {
  const name = assetName(icon)
  const dir = join(xc, `${name}.imageset`)
  mkdirSync(dir, { recursive: true })
  const ext = extname(icon.file)
  if (ext !== '.svg') {
    cpSync(join(assets, icon.file), join(dir, `${name}${ext}`))
    imageSet(name, [{ idiom: 'universal', filename: `${name}${ext}` }])
    continue
  }
  const svg = parseSvg(join(assets, icon.file))
  const [, , w, h] = svg.viewBox.split(/[\s,]+/).map(Number)
  const attrs = Object.entries(svg.root)
    .map(([k, v]) => ` ${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${v}"`)
    .join('')
  const file = (color) =>
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${svg.viewBox}"${attrs}>${forCoreSvg(svg.inner)}</svg>\n`.replaceAll(
      'currentColor',
      color,
    )
  const source = readFileSync(join(assets, icon.file), 'utf8')
  const oneInk = !/(?:fill|stroke|stop-color)="(?!none|currentColor|url)/.test(source)
  writeFileSync(join(dir, `${name}.svg`), file('#000000'))
  const images = [{ idiom: 'universal', filename: `${name}.svg` }]
  // A colored icon with black parts needs a second drawing for dark mode.
  if (!oneInk && source.includes('currentColor')) {
    writeFileSync(join(dir, `${name}-dark.svg`), file('#ffffff'))
    images.push({
      idiom: 'universal',
      filename: `${name}-dark.svg`,
      appearances: [{ appearance: 'luminosity', value: 'dark' }],
    })
  }
  imageSet(name, images, {
    'preserves-vector-representation': true,
    ...(oneInk ? { 'template-rendering-intent': 'template' } : {}),
  })
}

cpSync(join(root, 'catalog/catalog.json'), join(swift, 'Infericons/Resources/catalog.json'))

const camel = (s) => {
  const p = pascal(s)
  const c = p[0].toLowerCase() + p.slice(1)
  return /^\d/.test(c) ? `_${c}` : c
}
const cases = (ids) => {
  const seen = new Set()
  return ids
    .map((id) => {
      let n = camel(id)
      while (seen.has(n.toLowerCase())) n += 'Alt'
      seen.add(n.toLowerCase())
      return `  case \`${n}\` = ${json(id)}`
    })
    .join('\n')
}
write(
  join(swift, 'Infericons/Generated/Ids.swift'),
  `// Generated by scripts/generate.mjs.

public enum InferenceBrand: String, CaseIterable, Identifiable, Sendable {
${cases(Object.keys(catalog.brands))}

  public var id: String { rawValue }
}

public enum InferenceGlyph: String, CaseIterable, Identifiable, Sendable {
${cases(Object.keys(catalog.glyphs))}

  public var id: String { rawValue }
}
`,
)

console.log(`generated ${icons.length} icons and ${logos.length} directory logos`)
