// Generated.
import type { ReactElement } from 'react'
import type { IconProps } from '../createIcon.js'
import { createLogo } from '../createLogo.js'
import { AmdColor } from '../icons/AmdColor.js'
import { NvidiaColor } from '../icons/NvidiaColor.js'

const icons: Record<string, (props: IconProps) => ReactElement> = {
  "amd": AmdColor,
  "nvidia": NvidiaColor,
}
const brandOf: Record<string, string> = {"a10":"nvidia","a100-pcie":"nvidia","a100-sxm":"nvidia","a16":"nvidia","a30":"nvidia","a40":"nvidia","b200":"nvidia","b300":"nvidia","gb200":"nvidia","gb300":"nvidia","gh200":"nvidia","h100":"nvidia","h100-nvl":"nvidia","h100-pcie":"nvidia","h100-sxm":"nvidia","h200":"nvidia","h200-nvl":"nvidia","h200-sxm":"nvidia","l4":"nvidia","l40":"nvidia","l40s":"nvidia","mi300x":"amd","mi325x":"amd","mi350":"amd","mi355x":"amd","rtx-2000-ada":"nvidia","rtx-3060":"nvidia","rtx-3090":"nvidia","rtx-3090-ti":"nvidia","rtx-4000-ada":"nvidia","rtx-4070-ti":"nvidia","rtx-4070s-ti":"nvidia","rtx-4080":"nvidia","rtx-4080-super":"nvidia","rtx-4080s":"nvidia","rtx-4090":"nvidia","rtx-5000":"nvidia","rtx-5000-ada":"nvidia","rtx-5060-ti":"nvidia","rtx-5080":"nvidia","rtx-5090":"nvidia","rtx-5090d":"nvidia","rtx-6000":"nvidia","rtx-6000-ada":"nvidia","rtx-6000d":"nvidia","rtx-a2000":"nvidia","rtx-a4000":"nvidia","rtx-a4500":"nvidia","rtx-a5000":"nvidia","rtx-a6000":"nvidia","rtx-pro-4000-blackwell":"nvidia","rtx-pro-4500-blackwell":"nvidia","rtx-pro-5000":"nvidia","rtx-pro-5000-blackwell":"nvidia","rtx-pro-6000":"nvidia","t4":"nvidia","v100":"nvidia"}
const images: Record<string, string> = {

}

export const ids: readonly string[] = ["a10","a100-pcie","a100-sxm","a16","a30","a40","b200","b300","gb200","gb300","gh200","h100","h100-nvl","h100-pcie","h100-sxm","h200","h200-nvl","h200-sxm","l4","l40","l40s","mi300x","mi325x","mi350","mi355x","rtx-2000-ada","rtx-3060","rtx-3090","rtx-3090-ti","rtx-4000-ada","rtx-4070-ti","rtx-4070s-ti","rtx-4080","rtx-4080-super","rtx-4080s","rtx-4090","rtx-5000","rtx-5000-ada","rtx-5060-ti","rtx-5080","rtx-5090","rtx-5090d","rtx-6000","rtx-6000-ada","rtx-6000d","rtx-a2000","rtx-a4000","rtx-a4500","rtx-a5000","rtx-a6000","rtx-pro-4000-blackwell","rtx-pro-4500-blackwell","rtx-pro-5000","rtx-pro-5000-blackwell","rtx-pro-6000","t4","v100"]

export const GpuLogo = /* @__PURE__ */ createLogo(
  (id) => icons[brandOf[id] ?? ''],
  (id) => images[id],
)
