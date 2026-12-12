// Generated.
import type { ReactElement } from 'react'
import type { IconProps } from '../createIcon.js'
import { createLogo } from '../createLogo.js'
import { CivoColor } from '../icons/CivoColor.js'
import { Coreweave } from '../icons/Coreweave.js'
import { CrusoeColor } from '../icons/CrusoeColor.js'
import { Digitalocean } from '../icons/Digitalocean.js'
import { GcoreColor } from '../icons/GcoreColor.js'
import { Humain } from '../icons/Humain.js'
import { Lambda } from '../icons/Lambda.js'
import { Nebius } from '../icons/Nebius.js'
import { OvhcloudColor } from '../icons/OvhcloudColor.js'
import { PaperspaceColor } from '../icons/PaperspaceColor.js'
import { ScalewayColor } from '../icons/ScalewayColor.js'
import { TogetherColor } from '../icons/TogetherColor.js'
import { Verda } from '../icons/Verda.js'
import { VultrColor } from '../icons/VultrColor.js'

const icons: Record<string, (props: IconProps) => ReactElement> = {
  "civo": CivoColor,
  "coreweave": Coreweave,
  "crusoe": CrusoeColor,
  "digitalocean": Digitalocean,
  "gcore": GcoreColor,
  "humain": Humain,
  "lambda": Lambda,
  "nebius": Nebius,
  "ovhcloud": OvhcloudColor,
  "paperspace": PaperspaceColor,
  "scaleway": ScalewayColor,
  "together": TogetherColor,
  "verda": Verda,
  "vultr": VultrColor,
}
const brandOf: Record<string, string> = {"civo":"civo","coreweave":"coreweave","crusoe":"crusoe","digitalocean":"digitalocean","gcore":"gcore","humain":"humain","lambda":"lambda","nebius":"nebius","ovhcloud":"ovhcloud","paperspace":"paperspace","scaleway":"scaleway","together-ai":"together","verda":"verda","vultr":"vultr"}
const images: Record<string, string> = {
  "applied-digital": new URL('../../assets/directory/applied-digital.webp', import.meta.url).href,
  "boost-run": new URL('../../assets/directory/boost-run.webp', import.meta.url).href,
  "cipher-mining": new URL('../../assets/directory/cipher-mining.webp', import.meta.url).href,
  "core-scientific": new URL('../../assets/directory/core-scientific.webp', import.meta.url).href,
  "core42": new URL('../../assets/directory/core42.webp', import.meta.url).href,
  "cudo-compute": new URL('../../assets/directory/cudo-compute.webp', import.meta.url).href,
  "datacrunch": new URL('../../assets/directory/datacrunch.webp', import.meta.url).href,
  "e2e-networks": new URL('../../assets/directory/e2e-networks.webp', import.meta.url).href,
  "firmus": new URL('../../assets/directory/firmus.webp', import.meta.url).href,
  "fluence": new URL('../../assets/directory/fluence.webp', import.meta.url).href,
  "fluidstack": new URL('../../assets/directory/fluidstack.webp', import.meta.url).href,
  "genesis-cloud": new URL('../../assets/directory/genesis-cloud.webp', import.meta.url).href,
  "greennode": new URL('../../assets/directory/greennode.webp', import.meta.url).href,
  "highreso": new URL('../../assets/directory/highreso.webp', import.meta.url).href,
  "hut-8": new URL('../../assets/directory/hut-8.webp', import.meta.url).href,
  "hyperstack": new URL('../../assets/directory/hyperstack.webp', import.meta.url).href,
  "iren": new URL('../../assets/directory/iren.webp', import.meta.url).href,
  "nexgen-cloud": new URL('../../assets/directory/nexgen-cloud.webp', import.meta.url).href,
  "nscale": new URL('../../assets/directory/nscale.webp', import.meta.url).href,
  "ori": new URL('../../assets/directory/ori.webp', import.meta.url).href,
  "qumulusai": new URL('../../assets/directory/qumulusai.webp', import.meta.url).href,
  "radiant": new URL('../../assets/directory/radiant.webp', import.meta.url).href,
  "sakura-internet": new URL('../../assets/directory/sakura-internet.webp', import.meta.url).href,
  "sesterce": new URL('../../assets/directory/sesterce.webp', import.meta.url).href,
  "sharon-ai": new URL('../../assets/directory/sharon-ai.webp', import.meta.url).href,
  "sustainable-metal-cloud": new URL('../../assets/directory/sustainable-metal-cloud.webp', import.meta.url).href,
  "tensorwave": new URL('../../assets/directory/tensorwave.webp', import.meta.url).href,
  "terawulf": new URL('../../assets/directory/terawulf.webp', import.meta.url).href,
  "voltage-park": new URL('../../assets/directory/voltage-park.webp', import.meta.url).href,
  "whitefiber": new URL('../../assets/directory/whitefiber.webp', import.meta.url).href,
  "yotta": new URL('../../assets/directory/yotta.webp', import.meta.url).href,
}

export const ids: readonly string[] = ["applied-digital","boost-run","cipher-mining","civo","core-scientific","core42","coreweave","crusoe","cudo-compute","datacrunch","digitalocean","e2e-networks","firmus","fluence","fluidstack","gcore","genesis-cloud","greennode","highreso","humain","hut-8","hyperstack","iren","lambda","nebius","nexgen-cloud","nscale","ori","ovhcloud","paperspace","qumulusai","radiant","sakura-internet","scaleway","sesterce","sharon-ai","sustainable-metal-cloud","tensorwave","terawulf","together-ai","verda","voltage-park","vultr","whitefiber","yotta"]

export const NeocloudLogo = /* @__PURE__ */ createLogo(
  (id) => icons[brandOf[id] ?? ''],
  (id) => images[id],
)
