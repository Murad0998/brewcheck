import Foundation
import Vision
let data = FileHandle.standardInput.readDataToEndOfFile()
let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.usesLanguageCorrection = false
request.usesCPUOnly = true
try VNImageRequestHandler(data: data, options: [:]).perform([request])
for row in request.results ?? [] {
    if let candidate = row.topCandidates(1).first, candidate.confidence >= 0.5 {
        print(candidate.string)
    }
}
