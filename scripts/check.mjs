// Renders every React icon and checks that the catalog points at files that
// exist.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  models as allModels,
  brandForModel,
  brands,
  categories,
  companiesIn,
  gpus,
  modelFamilies,
  organizations,
} from '../packages/react/dist/catalog.js'
import { directoryLogos } from '../packages/react/dist/directory.js'
import { CompanyLogo } from '../packages/react/dist/logo.js'
import { icons } from '../packages/react/dist/registry.js'

const html = {}
for (const [key, Icon] of Object.entries(icons)) {
  html[key] = renderToStaticMarkup(createElement(Icon, { size: 32, title: key }))
  assert.match(html[key], /^(<svg|<link|<img)/, key)
}
for (const [id, url] of Object.entries(directoryLogos)) assert.ok(existsSync(new URL(url)), id)
for (const [id, brand] of Object.entries(brands)) assert.ok(brand.variants.length, id)
for (const entry of [...organizations, ...gpus]) {
  if (entry.brand) assert.ok(brands[entry.brand], `${entry.id}: unknown brand ${entry.brand}`)
}
for (const category of Object.keys(categories)) assert.ok(companiesIn(category).length, category)
for (const family of modelFamilies) if (family.brand) assert.ok(brands[family.brand], family.id)
for (const o of organizations) {
  if (o.brand || directoryLogos[o.id]) assert.ok(renderToStaticMarkup(createElement(CompanyLogo, { id: o.id })), o.id)
}
// Without this flag, one imported icon pulls in all of them.
const reactPackage = JSON.parse(readFileSync(new URL('../packages/react/package.json', import.meta.url), 'utf8'))
assert.equal(reactPackage.sideEffects, false)

const { exports } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
for (const [path, { default: file }] of Object.entries(exports)) {
  if (!file.includes('/sets/') || path === './glyphs') continue
  const set = await import(new URL(`../${file}`, import.meta.url))
  const [name] = Object.keys(set).filter((k) => k.endsWith('Logo'))
  assert.ok(set.ids.length, path)
  for (const id of set.ids) assert.ok(renderToStaticMarkup(createElement(set[name], { id })), `${path}: ${id}`)
}
const models = await import('../packages/react/dist/sets/models.js')
for (const m of allModels) assert.equal(models.brandForModel(m.id), brandForModel(m.id), m.id)

assert.equal(brandForModel('claude-sonnet-5-5'), 'claude')
assert.equal(brandForModel('meta-llama/llama-9'), 'llama')
assert.equal(brandForModel('no-such-thing'), null)
console.log(`ok: ${Object.keys(html).length} icons, ${Object.keys(directoryLogos).length} directory logos`)
