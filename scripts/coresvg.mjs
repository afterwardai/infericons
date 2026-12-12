// Apple's SVG renderer misreads compact path data (`a1 1 0 010 2`) and draws
// nothing for alpha masks. Both are rewritten before it sees a file.
import svgpath from 'svgpath'

export function forCoreSvg(markup) {
  let out = markup.replace(/(\sd=)(["'])([\s\S]*?)\2/g, (_, attr, q, d) => `${attr}${q}${svgpath(d).toString()}${q}`)
  // Editor data with no namespace declaration makes the file invalid XML.
  out = out
    .replace(/<(sodipodi|inkscape):[\w-]+\b[^>]*?(\/>|>[\s\S]*?<\/\1:[\w-]+>)/g, '')
    .replace(/\s(sodipodi|inkscape):[\w-]+=(["'])[\s\S]*?\2/g, '')
  if (/mask-type:\s*alpha/.test(out)) {
    out = out.replace(/<mask\b[\s\S]*?<\/mask>/g, '').replace(/\smask="[^"]*"/g, '')
  }
  return out
}
