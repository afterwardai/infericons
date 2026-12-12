// Writes the React and Swift packages from catalog/catalog.json and assets/.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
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
for (const d of [join(reactSrc, 'icons'), reactAssets, xc, swiftDirectory, join(swift, 'Infericons/Generated')]) {
  rmSync(d, { recursive: true, force: true })
  mkdirSync(d, { recursive: true })
}
const write = (p, text) => {
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const json = (v) => JSON.stringify(v)

// --- SVG helpers ---
function parseSvg(path) {
  const text = readFileSync(path, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<\?xml[^>]*>/, '')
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
const VARIANT_SUFFIX = { mono: '', color: 'Color', text: 'Text', 'text-cn': 'TextCn', brand: 'Brand', 'brand-color': 'BrandColor', 'text-color': 'TextColor', white: 'White', full: 'Full', 'full-white': 'FullWhite' }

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
write(join(reactSrc, 'index.ts'), [`export type { IconProps } from './createIcon.js'`, ...exportsList].join('\n') + '\n')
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
  brands: Object.fromEntries(Object.entries(catalog.brands).map(([id, b]) => [id, { name: b.name, variants: Object.keys(b.variants) }])),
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
export type Category = ${Object.keys(catalog.categories).map((c) => `'${c}'`).join(' | ')}
export interface ModelFamily { id: string; name: string; modality: string; maker: string | null; brand: string | null }
export interface Organization { id: string; name: string; categories: Category[]; kinds: string[]; website: string | null; brand: string | null }
export interface Project { id: string; name: string; organization: string; github: string | null; brand: string | null }
export interface Gpu { id: string; name: string; vendor: string; brand: string | null }
export interface Model { id: string; modality: string; brand: string | null }
${Object.entries({ brands: 'Record<string, Brand>', creators: 'Record<string, { name: string; brand: string | null }>', families: 'Record<string, string | null>', organizations: 'Organization[]', projects: 'Project[]', gpus: 'Gpu[]', models: 'Model[]', categories: 'Record<Category, string>', modelFamilies: 'ModelFamily[]' })
  .map(([k, t]) => `export const ${k}: ${t} = JSON.parse(${json(json(data[k]))})`)
  .join('\n')}

export const companiesIn = (category: Category): Organization[] =>
  organizations.filter((o) => o.categories.includes(category))

const byModel = new Map(models.map((m) => [m.id.toLowerCase(), m.brand]))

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
for (const o of logos) {
  cpSync(join(assets, o.logo), join(reactAssets, o.logo))
  cpSync(join(assets, o.logo), join(swiftDirectory, o.logo.replace('directory/', '')), { recursive: true })
}
write(
  join(reactSrc, 'directory.ts'),
  `// Generated. Raster logos of the Data Hub directory, one URL per organization.
export const directoryLogos: Record<string, string> = {
${logos.map((o) => `  ${json(o.id)}: new URL('../assets/${o.logo}', import.meta.url).href,`).join('\n')}
}
`,
)

// --- Swift asset catalog ---
write(
  join(reactSrc, 'logo.ts'),
  `// Imports every icon and logo URL.
import { createElement, type ReactElement } from 'react'
import { organizations } from './catalog.js'
import type { IconProps } from './createIcon.js'
import { directoryLogos } from './directory.js'
import { findIcon } from './registry.js'

const brandOf = new Map(organizations.map((o) => [o.id, o.brand]))

/** The vector mark of a company when there is one, else its raster logo. */
export function CompanyLogo({ id, size = '1em', title, ...props }: IconProps & { id: string }): ReactElement | null {
  const brand = brandOf.get(id)
  const Icon = brand ? findIcon(brand) : null
  if (Icon) return createElement(Icon, { size, title, ...props })
  const src = directoryLogos[id]
  if (!src) return null
  const { className, style } = props
  return createElement('img', {
    src,
    alt: title ?? '',
    height: size,
    width: size,
    className,
    style: { objectFit: 'contain', ...style },
  })
}
`,
)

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
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${svg.viewBox}"${attrs}>${forCoreSvg(svg.inner)}</svg>\n`.replaceAll('currentColor', color)
  const source = readFileSync(join(assets, icon.file), 'utf8')
  const oneInk = !/(?:fill|stroke|stop-color)="(?!none|currentColor|url)/.test(source)
  writeFileSync(join(dir, `${name}.svg`), file('#000000'))
  const images = [{ idiom: 'universal', filename: `${name}.svg` }]
  // A colored icon with black parts needs a second drawing for dark mode.
  if (!oneInk && source.includes('currentColor')) {
    writeFileSync(join(dir, `${name}-dark.svg`), file('#ffffff'))
    images.push({ idiom: 'universal', filename: `${name}-dark.svg`, appearances: [{ appearance: 'luminosity', value: 'dark' }] })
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
const cases = (type, ids) => {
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
${cases('InferenceBrand', Object.keys(catalog.brands))}

  public var id: String { rawValue }
}

public enum InferenceGlyph: String, CaseIterable, Identifiable, Sendable {
${cases('InferenceGlyph', Object.keys(catalog.glyphs))}

  public var id: String { rawValue }
}
`,
)

console.log(`generated ${icons.length} icons and ${logos.length} directory logos`)
