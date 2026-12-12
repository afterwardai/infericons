// rasterize <in.svg> <out.png>: draws one SVG into a PNG of at most 256 px.
import AppKit

let args = CommandLine.arguments
guard args.count == 3, let image = NSImage(contentsOfFile: args[1]),
  image.size.width > 0, image.size.height > 0
else { exit(1) }

let scale = 256 / max(image.size.width, image.size.height)
let width = max(1, Int(image.size.width * scale))
let height = max(1, Int(image.size.height * scale))
guard
  let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height, bitsPerSample: 8,
    samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
    bytesPerRow: 0, bitsPerPixel: 0)
else { exit(1) }

NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
image.draw(in: NSRect(x: 0, y: 0, width: width, height: height))
NSGraphicsContext.current?.flushGraphics()
// A file that draws nothing is a failure, so the caller can leave it out.
var inked = false
for x in 0..<width where !inked {
  for y in 0..<height where (rep.colorAt(x: x, y: y)?.alphaComponent ?? 0) > 0.1 {
    inked = true
    break
  }
}
guard inked else { exit(1) }
guard let png = rep.representation(using: .png, properties: [:]) else { exit(1) }
try png.write(to: URL(fileURLWithPath: args[2]))
