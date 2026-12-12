// Renders every React icon and checks that the catalog points at files that
// exist. With --preview it also writes preview/index.html.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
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

if (process.argv.includes('--preview')) {
  const catalog = JSON.parse(readFileSync(new URL('../catalog/catalog.json', import.meta.url)))
  const card = (label, art, search) =>
    `<figure data-s="${search.toLowerCase().replace(/"/g, '')}">${art}<figcaption>${label.replace(/</g, '&lt;')}</figcaption></figure>`
  const section = (title, cards, id = title) => `<section id="${id.toLowerCase().replace(/ /g, '-')}"><h2>${title} <small>${cards.length}</small></h2><div>${cards.join('')}</div></section>`
  const local = (s) => s.replace(/<link[^>]*>/g, '').replace(/src="file:[^"]*\/assets\//g, 'src="../packages/react/assets/')
  const iconCards = (prefix) =>
    Object.entries(html).filter(([k]) => k.startsWith('glyph/') === (prefix === 'glyph'))
      .map(([k, v]) => card(k.replace('glyph/', ''), local(v), k))
  const art = (brand, logo) => {
    const key = brand && [`${brand}/color`, `${brand}/mono`].find((k) => html[k])
    if (key) return local(html[key])
    return logo ? `<img loading="lazy" src="../assets/${logo}" alt="">` : '<i>?</i>'
  }
  const logoOf = new Map(catalog.organizations.map((o) => [o.id, o]))
  const families = catalog.modelFamilies.map((f) =>
    card(f.name, art(f.brand ?? logoOf.get(f.maker)?.brand, logoOf.get(f.maker)?.logo), `${f.name} ${f.modality} model`))
  const byCategory = Object.entries(catalog.categories).map(([id, title]) =>
    section(title, catalog.organizations.filter((o) => o.categories.includes(id) && (o.brand || o.logo))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((o) => card(o.name, art(o.brand, o.logo), `${o.name} ${id}`)), id))
  mkdirSync(new URL('../preview/', import.meta.url), { recursive: true })
  writeFileSync(new URL('../preview/index.html', import.meta.url), `<!doctype html><meta charset="utf-8"><title>Infericons</title>
<style>
:root{color-scheme:light dark}body{font:13px system-ui;margin:24px}input{font:inherit;padding:8px;width:320px;position:sticky;top:8px}
section>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
figure{margin:0;padding:12px 4px;border:1px solid #8884;border-radius:8px;display:flex;flex-direction:column;align-items:center;gap:8px;overflow:hidden}
figure svg,figure img{height:32px;max-width:104px;object-fit:contain}figcaption{opacity:.7;text-align:center;overflow-wrap:anywhere}
figure[data-s="architect/full"]{background:#fff;color:#000}figure[data-s="architect/white"],figure[data-s="architect/full-white"]{background:#0c1828;color:#fff}
[hidden]{display:none}nav{margin:12px 0}nav a{color:inherit}
</style>
<input placeholder="Search name, id or kind (sandbox_provider, gpu_cloud…)" oninput="for(const f of document.querySelectorAll('figure'))f.hidden=!f.dataset.s.includes(this.value.toLowerCase())">
<nav>${['model-families', ...Object.keys(catalog.categories), 'brands', 'glyphs'].map((id) => `<a href="#${id}">${catalog.categories[id] ?? id}</a>`).join(' · ')}</nav>
${section('Model families', families)}${byCategory.join('')}${section('Brands', iconCards('brand'))}${section('Glyphs', iconCards('glyph'))}`)
  console.log('wrote preview/index.html')
}
