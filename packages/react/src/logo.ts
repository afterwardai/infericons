// Imports every icon and logo URL. A set such as 'infericons/providers' is smaller.
import { organizations } from './catalog.js'
import { createLogo } from './createLogo.js'
import { directoryLogos } from './directory.js'
import { findIcon } from './registry.js'

const brandOf = /* @__PURE__ */ new Map(/* @__PURE__ */ organizations.map((o) => [o.id, o.brand]))

export const CompanyLogo = /* @__PURE__ */ createLogo(
  (id) => {
    const brand = brandOf.get(id)
    return brand ? findIcon(brand) : null
  },
  (id) => directoryLogos[id],
)
