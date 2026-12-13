const { kinds, entries, art, totals } = window.GALLERY
const $ = (id) => document.getElementById(id)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const byId = new Map(entries.map((e) => [e.id, e]))
for (const e of entries) e.search = [norm(e.name), ...[...e.terms.split(' '), ...(e.gpus ?? [])].map(norm)]

const FORMATS = { react: 'React', swift: 'SwiftUI', svg: 'SVG' }
const VARIANTS = {
  color: 'Color',
  mono: 'Mono',
  full: 'Full logo',
  'full-white': 'Full, white',
  white: 'White',
  text: 'Wordmark',
  'text-color': 'Wordmark color',
  'text-cn': 'Wordmark CN',
  'brand-color': 'Lockup color',
  brand: 'Lockup',
  site: 'Site icon',
}
const PAGE = 96

let kind = 'all'
let format = localStorage.getItem('infericons-format') ?? 'react'
let ground = 'auto'
let results = []
let shown = 0
let open = null // { entry, variant }

// The smallest entry point that holds this company's logo.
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
const reactLogo = (e) => {
  if (e.rasterById) return `import { Infericon } from 'infericons'\n\n<Infericon id="${e.company}" size={32} />`
  const [path, name] = SETS[e.category] ?? ['logo', 'CompanyLogo']
  return `import { ${name} } from 'infericons/${path}'\n\n<${name} id="${e.company}" size={32} />`
}

// The variants of one entry. A raster site icon is one more variant.
const variantsOf = (e) => [
  ...e.keys.map((key) => ({ key, id: key.split('/')[1], ...art[key] })),
  ...(e.logo
    ? [
        {
          id: 'site',
          plate: 'on-light',
          src: `assets/${e.logo}`,
          html: `<img loading="lazy" alt="" src="assets/${esc(e.logo)}">`,
          react: reactLogo(e),
          swift: `import InfericonsDirectory\n\nCompanyLogo("${e.company}", size: 32)`,
        },
      ]
    : []),
]

const isVector = (v) => v.html.startsWith('<svg')
// The markup of a file that stands alone, outside this page.
const svgFile = (v) =>
  v.html
    .replace(/ (width|height)="100%"/g, (_, side) => (side === 'height' ? ' height="32"' : ''))
    .replace(/ aria-hidden="true"/, '')
const codeFor = (v, f) => (f === 'svg' ? (isVector(v) ? svgFile(v) : null) : v[f])

// Colors the three snippet languages. Every piece is escaped, matched or not.
const TOKENS =
  /("[^"]*"|'[^']*')|\b(import|from)\b|(<\/?[A-Za-z][\w.]*|\/?>)|([\w:-]+(?==)|\b\w+(?=:))|(\b\d+\b)|(\.[a-z]\w*|\b[A-Z]\w*)/g
const CLASSES = ['string', 'keyword', 'tag', 'attr', 'number', 'type']
function highlight(code) {
  let out = ''
  let end = 0
  for (const m of code.matchAll(TOKENS)) {
    out += `${esc(code.slice(end, m.index))}<span class="t-${CLASSES[m.slice(1).findIndex(Boolean)]}">${esc(m[0])}</span>`
    end = m.index + m[0].length
  }
  return out + esc(code.slice(end))
}

async function copy(text, label) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const area = Object.assign(document.createElement('textarea'), { value: text })
    ;(open ? $('sheet') : document.body).append(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    if (!ok) return toast('Copy failed. Select the code and copy it.')
  }
  toast(`Copied ${label}`)
}

let timer
function toast(text) {
  const el = $('toast')
  // A modal dialog sits above the page, so the message has to be inside it.
  ;($('sheet').open ? $('sheet') : document.body).append(el)
  el.textContent = text
  el.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => el.classList.remove('show'), 1600)
}

// --- grid ---
const score = (e, q) => {
  if (e.search[0] === q) return 0
  if (e.search[0].startsWith(q)) return 1
  if (e.search.some((t) => t.startsWith(q))) return 2
  return e.search.some((t) => t.includes(q)) ? 3 : null
}

function find() {
  const q = norm($('q').value)
  let list = entries.filter((e) => (kind === 'all' ? q || e.kinds[0] !== 'glyph' : e.kinds.includes(kind)))
  if (q) {
    list = list
      .map((e) => [score(e, q), e])
      .filter(([s]) => s !== null)
      .sort((a, b) => a[0] - b[0])
      .map(([, e]) => e)
  }
  results = list
  shown = 0
  $('grid').innerHTML = ''
  $('hero').hidden = Boolean(q)
  $('empty').hidden = list.length > 0
  $('count').textContent = list.length
    ? `${list.length.toLocaleString('en-US')} ${kind === 'glyph' ? 'icons' : 'results'}`
    : ''
  more()
}

function more() {
  const html = results.slice(shown, shown + PAGE).map((e) => {
    const v = variantsOf(e)[0]
    return `<li class="card" data-id="${esc(e.id)}"><button class="open"><span class="art ${v.plate}">${v.html}</span><span class="name" title="${esc(e.name)}">${esc(e.name)}</span></button><button class="quick" aria-label="Copy code for ${esc(e.name)}">Copy</button></li>`
  })
  shown += html.length
  $('grid').insertAdjacentHTML('beforeend', html.join(''))
}
new IntersectionObserver(([hit]) => hit.isIntersecting && shown < results.length && more(), {
  rootMargin: '600px',
}).observe($('more'))

// --- sheet ---
function segmented(el, options, value, pick) {
  el.innerHTML = Object.entries(options)
    .map(([k, label]) => `<button data-v="${k}" aria-pressed="${k === value}">${label}</button>`)
    .join('')
  el.onclick = (event) => {
    const b = event.target.closest('button')
    if (b) pick(b.dataset.v)
  }
}

function setFormat(f) {
  format = f
  localStorage.setItem('infericons-format', f)
  segmented($('format'), FORMATS, format, setFormat)
  if (open) draw()
}

function draw() {
  const { entry, variant } = open
  const list = variantsOf(entry)
  const v = list[variant]
  $('title').textContent = entry.name
  $('note').textContent = [entry.note, entry.kinds.map((k) => kinds[k]).join(' · ')].filter(Boolean).join(' · ')
  $('stage').className = `stage ${ground === 'auto' ? v.plate : ''}`
  $('stage').dataset.ground = ground
  // New ids, so that this copy does not depend on the tile behind the sheet.
  $('stage').innerHTML = v.html.replace(/(\sid="|url\(#|href="#)/g, '$1sheet-')
  $('variants').hidden = list.length < 2
  $('variants').innerHTML = list
    .map(
      (o, i) =>
        `<button data-i="${i}" aria-pressed="${i === variant}"><span class="art ${o.plate}">${o.html.replace(/(\sid="|url\(#|href="#)/g, `$1v${i}-`)}</span>${VARIANTS[o.id] ?? o.id}</button>`,
    )
    .join('')
  segmented($('ground'), { auto: 'Auto', light: 'Light', dark: 'Dark' }, ground, (g) => {
    ground = g
    draw()
  })
  segmented($('tabs'), FORMATS, format, setFormat)
  const code = codeFor(v, format)
  $('snippet').innerHTML = code ? highlight(code) : 'This logo has no SVG. Download the file, or copy React or SwiftUI.'
  $('copy').disabled = !code
  $('copy').style.opacity = code ? 1 : 0.4
  const link = $('download')
  const name = `${entry.id}-${v.id}`
  if (isVector(v)) {
    if (link.href.startsWith('blob:')) URL.revokeObjectURL(link.href)
    link.href = URL.createObjectURL(new Blob([svgFile(v)], { type: 'image/svg+xml' }))
    link.download = `${name}.svg`
    link.textContent = 'Download SVG'
  } else {
    const src = v.src ?? v.html.match(/src="([^"]+)"/)[1]
    link.href = src
    link.download = `${name}${src.slice(src.lastIndexOf('.'))}`
    link.textContent = 'Download image'
  }
}

function show(id) {
  const entry = byId.get(id)
  if (!entry) return
  open = { entry, variant: 0 }
  ground = 'auto'
  draw()
  if (!$('sheet').open) $('sheet').showModal()
  history.replaceState(null, '', `#${encodeURIComponent(id)}`)
}

$('sheet').addEventListener('close', () => {
  open = null
  document.body.append($('toast'))
  history.replaceState(null, '', location.pathname + location.search)
})
$('sheet').onclick = (e) => e.target === $('sheet') && $('sheet').close()
$('close').onclick = () => $('sheet').close()
$('variants').onclick = (e) => {
  const b = e.target.closest('button')
  if (b) {
    open.variant = Number(b.dataset.i)
    draw()
  }
}
$('copy').onclick = () => copy(codeFor(variantsOf(open.entry)[open.variant], format), `${FORMATS[format]} code`)

$('grid').onclick = (event) => {
  const card = event.target.closest('.card')
  if (!card) return
  if (!event.target.closest('.quick')) return show(card.dataset.id)
  const entry = byId.get(card.dataset.id)
  const code = codeFor(variantsOf(entry)[0], format)
  if (code) copy(code, `${entry.name} for ${FORMATS[format]}`)
  else show(entry.id) // no SVG to copy: the sheet says what to do
}

// --- search and filters ---
const count = (k) => entries.filter((e) => (k === 'all' ? e.kinds[0] !== 'glyph' : e.kinds.includes(k))).length
const chips = () =>
  segmented(
    $('chips'),
    Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, `${v}<small>${count(k)}</small>`])),
    kind,
    (k) => {
      kind = k
      chips()
      find()
      scrollTo(0, 0)
    },
  )

$('q').oninput = () => {
  find()
  scrollTo(0, 0)
}
$('q').onkeydown = (e) => {
  if (e.key === 'Enter' && results.length) show(results[0].id)
  if (e.key === 'Escape') {
    $('q').value = ''
    find()
  }
}
addEventListener('keydown', (e) => {
  const typing = document.activeElement === $('q')
  if (!$('sheet').open && !typing && (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key === 'k'))) {
    e.preventDefault()
    $('q').focus()
  }
})
$('reset').onclick = () => {
  $('q').value = ''
  kind = 'all'
  chips()
  find()
}

const number = (n) => n.toLocaleString('en-US')
$('totals').innerHTML = [
  ['Assets', totals.icons + totals.logos],
  ['Vector icons', totals.icons],
  ['Company logos', totals.logos],
]
  .map(([label, n]) => `<div><dt>${label}</dt><dd>${number(n)}</dd></div>`)
  .join('')
$('swift-line').innerHTML = highlight($('swift-line').textContent)
$('install').onclick = (event) => {
  const b = event.target.closest('button')
  if (b) copy(b.previousElementSibling.textContent, b.dataset.name)
}

// Logos scattered beside the headline: id, left %, top %, size px, tilt deg.
const FLOATS = {
  left: [
    ['model-claude', 30, 17, 92, -10],
    ['mistral-ai', 72, 31, 60, 12],
    ['meta', 20, 47, 66, 0],
    ['deepseek', 62, 60, 84, 8],
    ['brand-nvidia', 24, 78, 58, -12],
    ['hugging-face', 70, 87, 64, 6],
  ],
  right: [
    ['openai', 68, 16, 80, 10],
    ['model-gemini', 27, 29, 62, -8],
    ['alibaba-qwen', 76, 46, 66, 0],
    ['google', 38, 61, 90, -9],
    ['cohere', 74, 77, 60, 12],
    ['ollama', 30, 88, 58, -6],
  ],
}
for (const [side, list] of Object.entries(FLOATS)) {
  const box = document.querySelector(`.floats.${side}`)
  for (const [id, x, y, size, turn] of list) {
    const entry = byId.get(id)
    if (!entry) continue
    const v = variantsOf(entry)[0]
    const b = Object.assign(document.createElement('button'), {
      className: 'float',
      onclick: () => show(id),
      ariaLabel: entry.name,
      title: entry.name,
    })
    b.style.cssText = `left:${x}%;top:${y}%;width:${size}px;height:${size}px;--turn:${turn}deg`
    b.innerHTML = v.html.replace(/(\sid="|url\(#|href="#)/g, `$1f-${id}-`)
    box.append(b)
  }
}

setFormat(format in FORMATS ? format : 'react')
chips()
find()
if (location.hash) show(decodeURIComponent(location.hash.slice(1)))
