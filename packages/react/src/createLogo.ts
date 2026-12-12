import { createElement, type ReactElement } from 'react'
import type { IconProps } from './createIcon.js'

export type LogoProps = IconProps & { id: string }

/** A logo by id: the vector mark when there is one, else the raster logo. */
export function createLogo(
  icon: (id: string) => ((props: IconProps) => ReactElement) | null | undefined,
  image: (id: string) => string | undefined = () => undefined,
) {
  return function Logo({ id, size = '1em', title, ...props }: LogoProps): ReactElement | null {
    const Icon = icon(id)
    if (Icon) return createElement(Icon, { size, title, ...props })
    const src = image(id)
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
}
