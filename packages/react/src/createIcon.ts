import { createElement, useId, type ImgHTMLAttributes, type ReactElement, type SVGProps } from 'react'

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  /** Height of the icon. A wordmark gets the width that its shape needs. */
  size?: number | string
  /** Names the icon for screen readers. Without it the icon is decoration. */
  title?: string
}

const a11y = (title: string | undefined) =>
  title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true }

export function createIcon(
  displayName: string,
  viewBox: string,
  rootAttributes: Record<string, string>,
  markup: string,
) {
  const [, , width = 24, height = 24] = viewBox.split(/[\s,]+/).map(Number)
  const ratio = width / height
  const hasIds = markup.includes(' id="')

  function Icon({ size = '1em', title, ...props }: IconProps): ReactElement {
    const unique = useId().replace(/:/g, '')
    // Two copies of one icon must not share gradient ids: a hidden first copy
    // would leave the second one unpainted.
    const html = hasIds
      ? markup.replace(/(\sid="|url\(#|href="#)([^")]+)/g, `$1${unique}-$2`)
      : markup
    const scaled = typeof size === 'number' ? size * ratio : ratio === 1 ? size : `calc(${size} * ${ratio})`
    return createElement('svg', {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox,
      height: size,
      width: scaled,
      fill: 'currentColor',
      ...rootAttributes,
      ...a11y(title),
      ...props,
      dangerouslySetInnerHTML: { __html: html },
    })
  }
  Icon.displayName = displayName
  return Icon
}

/** For the few brands that have only a raster logo. */
export function createImageIcon(displayName: string, src: string) {
  function Icon({ size = '1em', title, ...props }: IconProps): ReactElement {
    const { width, height, className, style } = props
    return createElement('img', {
      src,
      alt: title ?? '',
      height: height ?? size,
      width: width ?? size,
      className,
      style: { objectFit: 'contain', ...style },
    } satisfies ImgHTMLAttributes<HTMLImageElement>)
  }
  Icon.displayName = displayName
  return Icon
}
