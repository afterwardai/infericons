// brand-render <in.svg> <out.png> <width> <height> [...]: draws each SVG at an exact size.
import AppKit

var args = Array(CommandLine.arguments.dropFirst())
while args.count >= 4 {
  let (input, output, width, height) = (args[0], args[1], Int(args[2])!, Int(args[3])!)
  args.removeFirst(4)
  guard let image = NSImage(contentsOfFile: input),
    let rep = NSBitmapImageRep(
      bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height, bitsPerSample: 8,
      samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
      bytesPerRow: 0, bitsPerPixel: 0)
  else { fatalError("cannot draw \(input)") }
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  image.draw(in: NSRect(x: 0, y: 0, width: width, height: height))
  NSGraphicsContext.current?.flushGraphics()
  try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: output))
}
