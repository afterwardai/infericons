// Merges the company lists and the public directories into one list of
// companies, each with its categories. fetch.mjs and collect.mjs share it.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(root, p), 'utf8')

export const CATEGORIES = {
  lab: 'Model labs',
  'inference-provider': 'Inference providers',
  gateway: 'LLM gateways',
  neocloud: 'Neoclouds',
  hyperscaler: 'Hyperscalers',
  'gpu-provider': 'GPU providers',
  'gpu-company': 'GPU and chip companies',
  sandbox: 'Sandbox companies',
}

const HUB_KINDS = {
  model_provider: 'lab',
  inference_provider: 'inference-provider',
  llm_gateway: 'gateway',
  hyperscaler: 'hyperscaler',
  gpu_cloud: 'gpu-provider',
  decentralized: 'gpu-provider',
  hardware: 'gpu-company',
  sandbox_provider: 'sandbox',
}

export const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

// Hosts that many companies share, so they identify none of them.
const SHARED = /(^|\.)(github\.com|github\.io|huggingface\.co|notion\.site|gitbook\.io|vercel\.app|google\.com)$/
export function domainOf(url) {
  if (!url) return null
  try {
    const u = new URL(url.includes('://') ? url : `https://${url}`)
    return u.hostname.replace(/^(www|docs|api|platform|console|cloud)\./, '')
  } catch {
    return null
  }
}

/** `hub` is the Data Hub organizations as parsed YAML. */
export function companies(hub) {
  const list = []
  const byKey = new Map()
  const keys = (name, domain) => [norm(name), domain && !SHARED.test(domain) ? `d:${domain}` : null].filter(Boolean)

  function add({ id, name, url, category, from, github, extra }) {
    const domain = domainOf(url)
    // A name match wins; a domain match alone joins only different spellings.
    let entry = keys(name, domain)
      .map((k) => byKey.get(k))
      .find(Boolean)
    if (!entry) {
      entry = {
        id: id ?? slug(name),
        name,
        domain,
        url: url ?? null,
        github: null,
        categories: new Set(),
        from,
        ...extra,
      }
      list.push(entry)
    }
    for (const k of keys(name, domain)) if (!byKey.has(k)) byKey.set(k, entry)
    if (category) entry.categories.add(category)
    entry.github ??= github ?? null
    return entry
  }

  // The Data Hub tags these labs as hyperscalers.
  const NOT_HYPERSCALER = new Set(['minimax', 'moonshot-ai', 'stepfun'])

  for (const org of hub) {
    const entry = add({
      id: org.slug,
      name: org.name,
      url: org.website,
      from: 'data-hub',
      github: /github\.com\/([\w.-]+)/.exec(org.links?.github ?? '')?.[1],
      extra: { kinds: org.kinds ?? [], hubLogo: org.logo_url ?? null },
    })
    for (const kind of org.kinds ?? [])
      if (HUB_KINDS[kind] && !(kind === 'hyperscaler' && NOT_HYPERSCALER.has(org.slug)))
        entry.categories.add(HUB_KINDS[kind])
  }

  for (const [category, rows] of Object.entries(parse(read('data/companies.yaml')))) {
    for (const row of rows) {
      const [name, url, github] = row.split('|').map((s) => s.trim())
      add({ name, url: `https://${url}`, github, category, from: 'curated' })
    }
  }

  for (const p of JSON.parse(read('data/snapshots/openrouter-providers.json'))) {
    add({ name: p.name, url: p.url, category: 'inference-provider', from: 'openrouter' })
  }

  for (const p of JSON.parse(read('data/snapshots/modelsdev-providers.json'))) {
    // One company has a row for each plan and region, such as `alibaba-coding-plan-cn`.
    if (/(-coding-plan|-token-plan|-cn$|-plan-)/.test(p.id)) continue
    const entry = add({ name: p.name, url: p.url, from: 'models.dev' })
    entry.modelsdev ??= p.id
    if (!entry.categories.size) entry.categories.add('inference-provider')
  }

  const ids = new Set()
  for (const e of list) {
    while (ids.has(e.id)) e.id += '-2'
    ids.add(e.id)
    e.categories = [...e.categories].sort()
    e.kinds ??= []
  }
  return list
}
