// Renders every React icon and checks that the catalog points at files that
// exist.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { brandForModel, brands, categories, companiesIn, gpus, modelFamilies, organizations } from '../packages/react/dist/catalog.js'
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
assert.equal(brandForModel('claude-sonnet-5-5'), 'claude')
assert.equal(brandForModel('meta-llama/llama-9'), 'llama')
assert.equal(brandForModel('no-such-thing'), null)
console.log(`ok: ${Object.keys(html).length} icons, ${Object.keys(directoryLogos).length} directory logos`)

