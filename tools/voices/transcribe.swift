// Step 2: macOS speech recognition, with word timings, to check what each take really says.
import Speech
import AVFoundation
import CoreMedia
@main struct M { static func main() async throws {
  let loc = Locale(identifier: "zh_CN")
  for path in CommandLine.arguments.dropFirst() {
    let t = SpeechTranscriber(locale: loc, transcriptionOptions: [], reportingOptions: [], attributeOptions: [.audioTimeRange])
    if let req = try await AssetInventory.assetInstallationRequest(supporting: [t]) {
      FileHandle.standardError.write("installing zh_CN asset\n".data(using: .utf8)!)
      try await req.downloadAndInstall()
    }
    let a = SpeechAnalyzer(modules: [t])
    let f = try AVAudioFile(forReading: URL(fileURLWithPath: path))
    let task = Task { () -> [String] in
      var out: [String] = []
      for try await r in t.results { for run in r.text.runs {
        let s = String(r.text[run.range].characters)
        if let tr = run.audioTimeRange { out.append(String(format: "%@@%.2f-%.2f", s, tr.start.seconds, tr.end.seconds)) } else { out.append(s) }
      } }
      return out
    }
    if let last = try await a.analyzeSequence(from: f) { try await a.finalizeAndFinish(through: last) } else { await a.cancelAndFinishNow() }
    print(URL(fileURLWithPath: path).lastPathComponent, try await task.value.joined(separator: " "))
  }
}}
