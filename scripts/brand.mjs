// Writes brand/: the Infericons mark, wordmark, app icons, social image and banner.
// Needs macOS with Swift. Text is drawn as paths, so no file needs a font.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as fontkit from 'fontkit'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'brand')
mkdirSync(join(out, 'icons'), { recursive: true })
const catalog = JSON.parse(readFileSync(join(root, 'catalog/catalog.json'), 'utf8'))

const C = { ink: '#121212', paper: '#FFFFFF', cream: '#F8F6F2', muted: '#6F6D6B', accent: '#FF5C35', line: '#EFECE6' }

// --- type: Inter (OFL) ---
const fonts = Object.fromEntries(
  [400, 500, 600].map((w) => [
    w,
    fontkit.openSync(join(root, `node_modules/@fontsource/inter/files/inter-latin-${w}-normal.woff`)),
  ]),
)
function text(value, x, y, size, { weight = 500, color = C.ink, anchor = 'start', tracking = 0 } = {}) {
  const font = fonts[weight]
  const run = font.layout(value)
  const scale = size / font.unitsPerEm
  const width = run.advanceWidth * scale + tracking * size * (run.glyphs.length - 1)
  let pen = anchor === 'middle' ? x - width / 2 : x
  const paths = run.glyphs.map((glyph, i) => {
    const { xAdvance, xOffset } = run.positions[i]
    const d = glyph.path.toSVG()
    const at = `<path transform="translate(${pen + xOffset * scale} ${y}) scale(${scale} ${-scale})" d="${d}"/>`
    pen += xAdvance * scale + tracking * size
    return d ? at : ''
  })
  return { width, svg: `<g fill="${color}">${paths.join('')}</g>` }
}

// --- the mark: four tiles of a set, one of them lit ---
const tiles = (color, accent) =>
  `<rect x="14" y="14" width="16" height="16" rx="5" fill="${color}"/>` +
  `<circle cx="42" cy="22" r="8" fill="${accent}"/>` +
  `<circle cx="22" cy="42" r="8" fill="${color}"/>` +
  `<rect x="34" y="34" width="16" height="16" rx="5" fill="${color}"/>`
const mark = (ground, color, accent = C.accent, radius = 15) =>
  `<rect width="64" height="64" rx="${radius}" fill="${ground}"/>${tiles(color, accent)}`
const place = (inner, x, y, size) => `<g transform="translate(${x} ${y}) scale(${size / 64})">${inner}</g>`
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>\n`

function lockup(x, y, size, ground = C.ink, color = C.paper) {
  const name = text('Infericons', x + size * 1.3, y + size * 0.74, size * 0.7, {
    weight: 600,
    color: ground,
    tracking: -0.025,
  })
  return { width: size * 1.3 + name.width, svg: place(mark(ground, color), x, y, size) + name.svg }
}

// --- logos from the library ---
const assets = join(root, 'swift/Sources/Infericons/Resources/Icons.xcassets')
let copies = 0
function logo(name, x, y, size) {
  const source = readFileSync(join(assets, `${name}.imageset/${name}.svg`), 'utf8')
  const [, attrs, inner] = /<svg\b([^>]*)>([\s\S]*)<\/svg>/.exec(source)
  const [vx, vy, vw, vh] = /viewBox="([^"]+)"/
    .exec(attrs)[1]
    .split(/[\s,]+/)
    .map(Number)
  const paint = [...attrs.matchAll(/\s(fill|fill-rule|stroke|stroke-width)="[^"]*"/g)].map((m) => m[0]).join('')
  const scale = size / Math.max(vw, vh)
  const prefix = `l${copies++}-`
  const unique = inner.replace(/(\sid="|url\(#|href="#)/g, `$1${prefix}`)
  return `<g transform="translate(${x - (vw * scale) / 2} ${y - (vh * scale) / 2}) scale(${scale}) translate(${-vx} ${-vy})"${paint}>${unique}</g>`
}
// A logo on a cream tile, tilted. Every second one is a circle.
const tile = ([name, x, y, size, turn], i) =>
  `<g transform="rotate(${turn} ${x} ${y})"><rect x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" rx="${i % 2 ? size / 2 : size * 0.28}" fill="${C.cream}"/>${logo(name, x, y, size * 0.54)}</g>`

const count =
  Object.values(catalog.brands).reduce((n, b) => n + Object.keys(b.variants).length, 0) +
  Object.keys(catalog.glyphs).length +
  catalog.organizations.filter((o) => o.logo).length
const total = count.toLocaleString('en-US')

function social(w, h) {
  const mid = w / 2
  // name, x, y, size, tilt, for a 1200 x 630 frame
  const scattered = [
    ['claude-color', 118, 112, 132, -10],
    ['mistral-color', 250, 236, 84, 12],
    ['meta-color', 92, 320, 96, 0],
    ['deepseek-color', 224, 440, 118, 8],
    ['nvidia-color', 78, 536, 82, -12],
    ['huggingface-color', 328, 562, 88, 6],
    ['openai-mono', 1082, 108, 118, 10],
    ['gemini-color', 950, 232, 90, -8],
    ['qwen-color', 1112, 324, 96, 0],
    ['google-color', 972, 438, 126, -9],
    ['cohere-color', 1122, 540, 84, 12],
    ['ollama-mono', 872, 560, 86, -6],
  ]
  const head = { anchor: 'middle', tracking: -0.035 }
  const brand = lockup(0, 0, 48)
  return svg(
    w,
    h,
    `<rect width="${w}" height="${h}" fill="${C.paper}"/>` +
      scattered.map(tile).join('') +
      `<g transform="translate(${mid - brand.width / 2} 76)">${brand.svg}</g>` +
      text('Every logo', mid, 252, 86, head).svg +
      text('in inference.', mid, 346, 86, head).svg +
      text(`${total} logos and icons`, mid, 416, 30, { weight: 400, color: C.muted, anchor: 'middle' }).svg +
      text('for React and SwiftUI', mid, 456, 30, { weight: 400, color: C.muted, anchor: 'middle' }).svg,
  )
}

function banner() {
  const scattered = [
    ['claude-color', 92, 92, 104, -10],
    ['meta-color', 214, 190, 72, 0],
    ['deepseek-color', 110, 292, 92, 8],
    ['mistral-color', 270, 72, 62, 12],
    ['nvidia-color', 262, 316, 66, -10],
    ['openai-mono', 1188, 94, 98, 10],
    ['qwen-color', 1064, 184, 74, 0],
    ['google-color', 1170, 290, 96, -9],
    ['gemini-color', 1012, 76, 66, -8],
    ['huggingface-color', 1018, 314, 68, 8],
  ]
  const brand = lockup(0, 0, 44)
  return svg(
    1280,
    400,
    `<rect width="1280" height="400" rx="28" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>` +
      scattered.map(tile).join('') +
      `<g transform="translate(${640 - brand.width / 2} 62)">${brand.svg}</g>` +
      text('Every logo in inference.', 640, 216, 62, { anchor: 'middle', tracking: -0.035 }).svg +
      text(`${total} logos and icons for React and SwiftUI`, 640, 278, 24, {
        weight: 400,
        color: C.muted,
        anchor: 'middle',
      }).svg,
  )
}

function sheet() {
  const card = (x, y, w, h, fill, body, label, labelColor = C.muted) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="24" fill="${fill}"/>${body}` +
    text(label, x + 24, y + h - 24, 18, { color: labelColor }).svg
  const centered = (cx, cy, size, ground, color) => {
    const l = lockup(0, 0, size, ground, color)
    return `<g transform="translate(${cx - l.width / 2} ${cy - size / 2})">${l.svg}</g>`
  }
  const swatches = Object.entries({ Ink: C.ink, Paper: C.paper, Cream: C.cream, Muted: C.muted, Accent: C.accent })
    .map(([name, hex], i) => {
      const x = 48 + i * 304
      return (
        `<rect x="${x}" y="736" width="288" height="128" rx="20" fill="${hex}" stroke="${C.line}" stroke-width="2"/>` +
        text(name, x, 900, 20, { weight: 600 }).svg +
        text(hex, x, 928, 18, { weight: 400, color: C.muted }).svg
      )
    })
    .join('')
  return svg(
    1600,
    980,
    `<rect width="1600" height="980" fill="${C.paper}"/>` +
      text('Infericons brand kit', 48, 90, 48, { tracking: -0.03 }).svg +
      card(48, 130, 744, 280, C.cream, centered(420, 255, 72, C.ink, C.paper), 'Wordmark') +
      card(808, 130, 744, 280, C.ink, centered(1180, 255, 72, C.paper, C.ink), 'Wordmark, reversed', '#A8A6A3') +
      card(48, 426, 364, 280, C.cream, place(mark(C.ink, C.paper), 156, 478, 148), 'Mark') +
      card(428, 426, 364, 280, C.ink, place(mark(C.paper, C.ink), 536, 478, 148), 'Mark, reversed', '#A8A6A3') +
      card(808, 426, 364, 280, C.cream, place(mark(C.ink, C.paper, C.paper), 916, 478, 148), 'One color') +
      card(
        1188,
        426,
        364,
        280,
        C.cream,
        text('Aa', 1370, 576, 112, { anchor: 'middle' }).svg +
          text('Inter 400, 500, 600', 1370, 626, 20, { weight: 400, color: C.muted, anchor: 'middle' }).svg,
        'Type',
      ) +
      swatches,
  )
}

const write = (name, data) => writeFileSync(join(out, name), data)
write('mark.svg', svg(64, 64, mark(C.ink, C.paper)))
write('mark-reversed.svg', svg(64, 64, mark(C.paper, C.ink)))
write('mark-mono.svg', svg(64, 64, mark(C.ink, C.paper, C.paper)))
for (const [name, ground, color] of [
  ['wordmark', C.ink, C.paper],
  ['wordmark-reversed', C.paper, C.ink],
]) {
  const l = lockup(0, 0, 64, ground, color)
  write(`${name}.svg`, svg(Math.ceil(l.width), 64, l.svg))
}
// iOS and Android round the corners themselves, so the app icon is full bleed.
write('icons/app-icon.svg', svg(64, 64, mark(C.ink, C.paper, C.accent, 0)))
write('og.svg', social(1200, 630))
write('banner.svg', banner())
write('brand-sheet.svg', sheet())

const jobs = [
  ...[16, 32, 48, 192, 512].map((n) => ['mark.svg', `icons/icon-${n}.png`, n, n]),
  ['icons/app-icon.svg', 'icons/apple-touch-icon.png', 180, 180],
  ['icons/app-icon.svg', 'icons/app-icon-1024.png', 1024, 1024],
  ['og.svg', 'og.png', 1200, 630],
  ['banner.svg', 'banner.png', 2560, 800],
  ['brand-sheet.svg', 'brand-sheet.png', 1600, 980],
]
execFileSync(
  'swift',
  [
    join(root, 'scripts/brand-render.swift'),
    ...jobs.flatMap(([a, b, w, h]) => [join(out, a), join(out, b), String(w), String(h)]),
  ],
  { stdio: 'inherit' },
)

// An .ico is a small header in front of PNG files.
const pngs = [16, 32, 48].map((n) => [n, readFileSync(join(out, `icons/icon-${n}.png`))])
const header = Buffer.alloc(6 + 16 * pngs.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(pngs.length, 4)
let offset = header.length
pngs.forEach(([n, data], i) => {
  const at = 6 + 16 * i
  header.writeUInt8(n, at)
  header.writeUInt8(n, at + 1)
  header.writeUInt16LE(1, at + 4)
  header.writeUInt16LE(32, at + 6)
  header.writeUInt32LE(data.length, at + 8)
  header.writeUInt32LE(offset, at + 12)
  offset += data.length
})
write('icons/favicon.ico', Buffer.concat([header, ...pngs.map(([, data]) => data)]))
console.log('wrote brand/')
