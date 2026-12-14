// Dev tool: scans each frame video and writes per-time layout keyframes
// (green video slots + white headline bars) to src/frames/layouts/*.json
//
// usage: swift tools/analyzeFrames.swift
import Foundation
import AVFoundation
import CoreGraphics

let root = FileManager.default.currentDirectoryPath
let videos: [(String, String)] = [
  ("frame_1", "frame1_breaking_headline.mp4"),
  ("frame_2", "frame2_breaking_single.mp4"),
  ("frame_3", "frame3_breaking_double.mp4"),
  ("frame_4", "frame4_breaking_triple.mp4"),
]
let expectedSlots = ["frame_1": 1, "frame_2": 1, "frame_3": 2, "frame_4": 3]
let sampleFPS = 20.0
let W = 424, H = 238 // analysis grid

struct Box { var x0: Int, y0: Int, x1: Int, y1: Int, area: Int }

func components(_ mask: [Bool], minArea: Int) -> [Box] {
  var seen = [Bool](repeating: false, count: W * H)
  var out: [Box] = []
  for y in 0..<H { for x in 0..<W {
    let i = y * W + x
    if mask[i] && !seen[i] {
      var stack = [i]; seen[i] = true
      var b = Box(x0: x, y0: y, x1: x, y1: y, area: 0)
      while let c = stack.popLast() {
        let cx = c % W, cy = c / W
        b.area += 1
        b.x0 = min(b.x0, cx); b.y0 = min(b.y0, cy); b.x1 = max(b.x1, cx); b.y1 = max(b.y1, cy)
        for (dx, dy) in [(1,0),(-1,0),(0,1),(0,-1)] {
          let nx = cx + dx, ny = cy + dy
          if nx >= 0 && ny >= 0 && nx < W && ny < H {
            let ni = ny * W + nx
            if mask[ni] && !seen[ni] { seen[ni] = true; stack.append(ni) }
          }
        }
      }
      if b.area >= minArea { out.append(b) }
    }
  }}
  return out
}

func r4(_ v: Double) -> Double { (v * 10000).rounded() / 10000 }
func rect(_ b: Box) -> [Double] {
  [r4(Double(b.x0) / Double(W)), r4(Double(b.y0) / Double(H)),
   r4(Double(b.x1 - b.x0 + 1) / Double(W)), r4(Double(b.y1 - b.y0 + 1) / Double(H))]
}

for (id, file) in videos {
  let url = URL(fileURLWithPath: "\(root)/src/assets/videoFrem/\(file)")
  let asset = AVURLAsset(url: url)
  let duration = CMTimeGetSeconds(asset.duration)
  let gen = AVAssetImageGenerator(asset: asset)
  gen.appliesPreferredTrackTransform = true
  gen.requestedTimeToleranceBefore = .zero
  gen.requestedTimeToleranceAfter = .zero
  gen.maximumSize = CGSize(width: W, height: H)
  let count = Int((duration * sampleFPS).rounded(.down)) + 1
  var samples: [[String: Any]] = []
  let expected = expectedSlots[id] ?? 1

  for n in 0..<count {
    let t = Double(n) / sampleFPS
    guard let img = try? gen.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) else { continue }
    var data = [UInt8](repeating: 0, count: W * H * 4)
    let ctx = CGContext(data: &data, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4,
                        space: CGColorSpaceCreateDeviceRGB(),
                        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.draw(img, in: CGRect(x: 0, y: 0, width: W, height: H))

    var green = [Bool](repeating: false, count: W * H)
    var white = [Bool](repeating: false, count: W * H)
    for i in 0..<(W * H) {
      let r = Int(data[i*4]), g = Int(data[i*4+1]), b = Int(data[i*4+2])
      green[i] = g > 165 && r < 110 && b < 90
      white[i] = r > 225 && g > 225 && b > 225
    }

    // video slots
    var slotBoxes = components(green, minArea: W * H / 80)
    slotBoxes.sort { $0.area > $1.area }
    slotBoxes = Array(slotBoxes.prefix(expected)).sorted { $0.x0 < $1.x0 }
    let slots: [[Double]?] = slotBoxes.count == expected ? slotBoxes.map { rect($0) } : Array(repeating: nil, count: expected)

    // headline bars: wide & short white regions
    let whiteBoxes = components(white, minArea: W * H / 150).filter {
      let w = Double($0.x1 - $0.x0 + 1) / Double(W), h = Double($0.y1 - $0.y0 + 1) / Double(H)
      return w > 0.25 && h > 0.04 && h < 0.2
    }
    func bar(top: Bool) -> [Double]? {
      let cands = whiteBoxes.filter { (Double($0.y0 + $0.y1) / 2 / Double(H) < 0.5) == top }
      guard let b = cands.max(by: { $0.area < $1.area }) else { return nil }
      // empty when (almost) every pixel in the bar is white
      var nonWhite = 0
      let total = (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1)
      for y in b.y0...b.y1 { for x in b.x0...b.x1 where !white[y * W + x] { nonWhite += 1 } }
      let empty = Double(nonWhite) / Double(total) < 0.012
      return rect(b) + [empty ? 1 : 0]
    }

    var sample: [String: Any] = ["t": r4(t)]
    sample["slots"] = slots.map { $0 as Any? ?? NSNull() }
    sample["top"] = bar(top: true) as Any? ?? NSNull()
    sample["bottom"] = bar(top: false) as Any? ?? NSNull()
    samples.append(sample)
  }

  let json: [String: Any] = ["id": id, "duration": r4(duration), "fps": sampleFPS, "samples": samples]
  let out = try! JSONSerialization.data(withJSONObject: json, options: [.sortedKeys])
  try! out.write(to: URL(fileURLWithPath: "\(root)/src/frames/layouts/\(id).json"))
  print("\(id): \(samples.count) samples, \(duration)s")
}
