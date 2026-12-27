// Outlines "menuf" in Inter Light (wght 300, opsz 14, the same cut Google Fonts serves) for brand.js and img/logo.
// Usage: swift scripts/outline-logo.swift path/to/Inter[opsz,wght].ttf > path.txt  (font from github.com/google/fonts, OFL)
import Foundation
import CoreText
import CoreGraphics
let url = URL(fileURLWithPath: CommandLine.arguments[1]) as CFURL
let descs = CTFontManagerCreateFontDescriptorsFromURL(url) as! [CTFontDescriptor]
let wght = 0x77676874, opsz = 0x6F70737A
let vd = CTFontDescriptorCreateCopyWithAttributes(descs[0], [kCTFontVariationAttribute: [wght: 300, opsz: 14]] as CFDictionary)
let font = CTFontCreateWithFontDescriptor(vd, 96, nil)
let text = "menuf"
let attr = NSAttributedString(string: text, attributes: [kCTFontAttributeName as NSAttributedString.Key: font, kCTKernAttributeName as NSAttributedString.Key: -2])
let line = CTLineCreateWithAttributedString(attr)
let width = CTLineGetTypographicBounds(line, nil, nil, nil)
let startX = 274.0 - width, baseline = 104.0
var d = ""
func f(_ v: CGFloat) -> String { String(format: "%.2f", v).replacingOccurrences(of: ".00", with: "") }
for run in CTLineGetGlyphRuns(line) as! [CTRun] {
  let n = CTRunGetGlyphCount(run)
  var glyphs = [CGGlyph](repeating: 0, count: n), pos = [CGPoint](repeating: .zero, count: n)
  CTRunGetGlyphs(run, CFRange(location: 0, length: n), &glyphs)
  CTRunGetPositions(run, CFRange(location: 0, length: n), &pos)
  for i in 0..<n {
    guard let p = CTFontCreatePathForGlyph(font, glyphs[i], nil) else { continue }
    let ox = startX + pos[i].x
    p.applyWithBlock { el in
      let e = el.pointee, pts = e.points
      let X = { (q: CGPoint) in f(ox + q.x) }, Y = { (q: CGPoint) in f(baseline - q.y) }
      switch e.type {
      case .moveToPoint: d += "M\(X(pts[0])) \(Y(pts[0]))"
      case .addLineToPoint: d += "L\(X(pts[0])) \(Y(pts[0]))"
      case .addQuadCurveToPoint: d += "Q\(X(pts[0])) \(Y(pts[0])) \(X(pts[1])) \(Y(pts[1]))"
      case .addCurveToPoint: d += "C\(X(pts[0])) \(Y(pts[0])) \(X(pts[1])) \(Y(pts[1])) \(X(pts[2])) \(Y(pts[2]))"
      case .closeSubpath: d += "Z"
      @unknown default: break
      }
    }
  }
}
FileHandle.standardError.write("width \(width) start \(startX)\n".data(using: .utf8)!)
print(d)
