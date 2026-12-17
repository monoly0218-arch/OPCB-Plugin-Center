import AppKit
// Tabler chart-bar, same geometry as the 24 x 24 dock SVG.
let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 96, pixelsHigh: 96, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
NSColor(deviceWhite: 38/255, alpha: 1).setStroke()
for (x,y) in [(3,12),(15,8),(9,4)] {
    let rect = NSRect(x: x*4,y: 16,width: 24,height:(20-y)*4)
    let p = NSBezierPath(roundedRect: rect,xRadius:4,yRadius:4)
    p.lineWidth = 8
    p.stroke()
}
let line = NSBezierPath()
line.move(to:NSPoint(x:16,y:16))
line.line(to:NSPoint(x:72,y:16))
line.lineWidth = 8
line.stroke()
try bitmap.representation(using:.png, properties:[:])!.write(to:URL(fileURLWithPath:CommandLine.arguments[1]))
