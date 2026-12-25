import Foundation
import Vision
struct Sample: Decodable { let name: String }
struct Row: Encodable { let name: String; let ms: Int; let raw: String }
let root = URL(fileURLWithPath: "build/ocr", isDirectory: true)
let samples = try JSONDecoder().decode([Sample].self, from: Data(contentsOf: root.appendingPathComponent("samples.json")))
var rows = [Row]()
for sample in samples {
    let image = try Data(contentsOf: root.appendingPathComponent(sample.name))
    let start = ProcessInfo.processInfo.systemUptime
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = false
    try VNImageRequestHandler(data: image, options: [:]).perform([request])
    let text = (request.results ?? []).compactMap { observation -> String? in
        guard let best = observation.topCandidates(1).first, best.confidence >= 0.5 else { return nil }
        return best.string
    }.joined(separator: "\n")
    let ms = Int(((ProcessInfo.processInfo.systemUptime-start)*1000).rounded())
    rows.append(Row(name:sample.name, ms:ms, raw:text))
}
try JSONEncoder().encode(["rows":rows]).write(to: root.appendingPathComponent("vision.json"))
