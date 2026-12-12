// Generated.
import type { ReactElement } from 'react'
import type { IconProps } from '../createIcon.js'
import { createLogo } from '../createLogo.js'
import { AlibabacloudColor } from '../icons/AlibabacloudColor.js'
import { AwsColor } from '../icons/AwsColor.js'
import { CloudflareColor } from '../icons/CloudflareColor.js'
import { GoogleColor } from '../icons/GoogleColor.js'
import { GooglecloudColor } from '../icons/GooglecloudColor.js'
import { HuaweicloudColor } from '../icons/HuaweicloudColor.js'
import { Ibm } from '../icons/Ibm.js'
import { MetaColor } from '../icons/MetaColor.js'
import { MicrosoftColor } from '../icons/MicrosoftColor.js'
import { Oracle } from '../icons/Oracle.js'
import { TencentcloudColor } from '../icons/TencentcloudColor.js'
import { VolcengineColor } from '../icons/VolcengineColor.js'

const icons: Record<string, (props: IconProps) => ReactElement> = {
  "alibabacloud": AlibabacloudColor,
  "aws": AwsColor,
  "cloudflare": CloudflareColor,
  "google": GoogleColor,
  "googlecloud": GooglecloudColor,
  "huaweicloud": HuaweicloudColor,
  "ibm": Ibm,
  "meta": MetaColor,
  "microsoft": MicrosoftColor,
  "oracle": Oracle,
  "tencentcloud": TencentcloudColor,
  "volcengine": VolcengineColor,
}
const brandOf: Record<string, string> = {"alibaba-cloud":"alibabacloud","aws":"aws","cloudflare":"cloudflare","google":"google","google-cloud":"googlecloud","huawei-cloud":"huaweicloud","ibm":"ibm","meta":"meta","microsoft":"microsoft","oracle":"oracle","tencent-cloud":"tencentcloud","volcengine":"volcengine"}
const images: Record<string, string> = {
  "baidu-ai-cloud": new URL('../../assets/directory/baidu-ai-cloud.webp', import.meta.url).href,
  "kingsoft-cloud": new URL('../../assets/directory/kingsoft-cloud.webp', import.meta.url).href,
}

export const ids: readonly string[] = ["alibaba-cloud","aws","baidu-ai-cloud","cloudflare","google","google-cloud","huawei-cloud","ibm","kingsoft-cloud","meta","microsoft","oracle","tencent-cloud","volcengine"]

export const HyperscalerLogo = /* @__PURE__ */ createLogo(
  (id) => icons[brandOf[id] ?? ''],
  (id) => images[id],
)
