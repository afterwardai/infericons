// Imports every icon and logo URL.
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
