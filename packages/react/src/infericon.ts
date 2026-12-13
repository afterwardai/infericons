import { type ComponentType, createElement, lazy, type ReactElement, Suspense } from 'react'
import { createImageIcon, type IconProps } from './createIcon.js'
import { brandOfCompany, brandOfGpu, iconLoaders, type KnownId, logoLoaders, variantsOfBrand } from './infericonData.js'
import { brandForModel } from './modelBrand.js'

/** A company, brand, GPU, glyph or model name. Any string is allowed; the known ones autocomplete. */
export type InfericonId = KnownId | (string & {})

export type InfericonProps = IconProps & {
  id: InfericonId
  /** `color` unless said. A brand without it gives color, then mono. */
  variant?: string
}

const own = <T>(table: Record<string, T>, key: string): T | undefined =>
  Object.hasOwn(table, key) ? table[key] : undefined

/** The artwork that an id names, such as `claude/color`, or null when there is none. */
export function resolveInfericon(id: string, variant = 'color'): string | null {
  const pick = (brand: string | null | undefined) => {
    const have = brand ? own(variantsOfBrand, brand) : undefined
    if (!have) return null
    return `${brand}/${[variant, 'color', 'mono'].find((v) => have.includes(v)) ?? have[0]}`
  }
  // A company comes first: some share a name with another company's artwork.
  const company = own(brandOfCompany, id)
  if (company) return pick(company)
  if (own(logoLoaders, id)) return `logo/${id}`
  return (
    pick(id) ?? pick(own(brandOfGpu, id)) ?? (own(iconLoaders, `glyph/${id}`) ? `glyph/${id}` : pick(brandForModel(id)))
  )
}

type Icon = ComponentType<IconProps>

/** A key from `resolveInfericon` always has a loader. */
async function load(key: string): Promise<Icon> {
  if (key.startsWith('logo/')) {
    const id = key.slice(5)
    const image = await logoLoaders[id]?.()
    return createImageIcon(id, image?.default ?? '')
  }
  const module = await iconLoaders[key]?.()
  return Object.values(module ?? {})[0] as Icon
}

const cache = new Map<string, ComponentType<IconProps>>()

function lazyIcon(key: string) {
  let icon = cache.get(key)
  if (!icon) {
    icon = lazy<Icon>(() =>
      load(key).then(
        (component) => ({ default: component }),
        // A download that fails leaves a gap, and the next render tries again.
        () => {
          cache.delete(key)
          return { default: () => null }
        },
      ),
    )
    cache.set(key, icon)
  }
  return icon
}

/**
 * Any logo by its id. Only the artwork on screen is downloaded, so an empty box
 * of the same size shows until it arrives.
 */
export function Infericon({ id, variant, size = '1em', ...props }: InfericonProps): ReactElement | null {
  const key = resolveInfericon(id, variant)
  if (!key) return null
  const box = { display: 'inline-block', width: size, height: size }
  return createElement(
    Suspense,
    { fallback: createElement('span', { 'aria-hidden': true, className: props.className, style: box }) },
    createElement(lazyIcon(key), { size, ...props }),
  )
}
