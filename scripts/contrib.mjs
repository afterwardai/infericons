// Merges the logos in contrib/ into catalog/catalog.json and assets/. It needs
// only this repository, so `npm run build` runs it for every contributor.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parse } from 'yaml'
import { CATEGORIES } from './companies.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const FILES = ['color.svg', 'mono.svg', 'logo.png', 'logo.jpg']
const MAX_BYTES = 100_000

/** The markup is inlined into pages, so anything that could run, fetch or restyle the page stays out. */
export const safeSvg = (svg) =>
  /<svg\b[\s\S]*<\/svg>/.test(svg) &&
  !/<script|<style|<foreignObject|<image|\son\w+=|href\s*=\s*["'](?!#)|url\(\s*["']?(?!#)/i.test(svg)

/** Copies `from` over `to` when they differ, and says if it did. */
function put(from, to) {
  if (existsSync(to) && readFileSync(from).equals(readFileSync(to))) return false
  mkdirSync(join(to, '..'), { recursive: true })
  copyFileSync(from, to)
  return true
}

function read(entry) {
  const { id, name, website, categories, source } = entry
  const fail = (why) => {
    throw new Error(`contrib/logos.yaml, ${id ?? name ?? 'entry'}: ${why}`)
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? '')) fail('id must be lower case words joined by "-"')
  if (!name) fail('name is missing')
  if (!/^https:\/\//.test(website ?? '')) fail('website must start with https://')
  if (!source) fail('source is missing: say where the artwork came from')
  if (!Array.isArray(categories) || !categories.length) fail('categories is missing')
  for (const c of categories)
    if (!CATEGORIES[c]) fail(`unknown category "${c}". Use: ${Object.keys(CATEGORIES).join(', ')}`)

  const dir = join(root, 'contrib/logos', id)
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => !f.startsWith('.')) : []
  if (!files.length) fail(`no artwork in contrib/logos/${id}/`)
  for (const file of files) {
    if (!FILES.includes(file)) fail(`unexpected file ${file}. Use: ${FILES.join(', ')}`)
    if (statSync(join(dir, file)).size > MAX_BYTES) fail(`${file} is over ${MAX_BYTES / 1000} KB`)
    if (file.endsWith('.svg')) {
      const svg = readFileSync(join(dir, file), 'utf8')
      if (!safeSvg(svg)) fail(`${file} holds a script, style, image or outside link`)
      if (!/<svg\b[^>]*\sviewBox="/.test(svg)) fail(`${file} needs a viewBox`)
    }
  }
  return { ...entry, dir, files }
}

/** Changes `catalog` and assets/ in place. */
export function applyContributions(catalog) {
  const entries = (parse(readFileSync(join(root, 'contrib/logos.yaml'), 'utf8')) ?? []).map(read)
  const seen = new Set()
  for (const { id, name, website, categories, source, dir, files } of entries) {
    if (seen.has(id)) throw new Error(`contrib/logos.yaml: ${id} is listed twice`)
    seen.add(id)

    let org = catalog.organizations.find((o) => o.id === id)
    if (!org) {
      org = { id, name, categories: [], kinds: [], website, brand: null, logo: null, logoSource: null }
      catalog.organizations.push(org)
      catalog.organizations.sort((a, b) => a.id.localeCompare(b.id))
    }
    org.categories = [...new Set([...org.categories, ...categories])]

    for (const file of files) {
      const from = join(dir, file)
      if (file.endsWith('.svg')) {
        const variant = file.slice(0, -4)
        const rel = `brands/${id}/${file}`
        catalog.brands[id] ??= { name, source, variants: {} }
        catalog.brands[id].variants[variant] = rel
        put(from, join(root, 'assets', rel))
        org.brand = id
      } else {
        const rel = `directory/${id}${file.slice(4)}`
        if (org.logo && org.logo !== rel) rmSync(join(root, 'assets', org.logo), { force: true })
        // A changed raster logo must be converted again.
        if (put(from, join(root, 'assets', rel)))
          rmSync(join(root, 'packages/react/assets/directory', `${id}.webp`), { force: true })
        org.logo = rel
        org.logoSource = source
      }
    }
  }
  catalog.brands = Object.fromEntries(Object.entries(catalog.brands).sort(([a], [b]) => a.localeCompare(b)))
  return entries.length
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = join(root, 'catalog/catalog.json')
  const before = readFileSync(path, 'utf8')
  const catalog = JSON.parse(before)
  const count = applyContributions(catalog)
  const after = `${JSON.stringify(catalog, null, 1)}\n`
  if (count && after !== before) writeFileSync(path, after)
  console.log(`applied ${count} contributed logos`)
}
