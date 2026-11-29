// "Setar classes" — the Mac action for the decisions a filename cannot make.
//
// It asks the NAS (through setar-operator.sh, bundled beside this binary)
// what is outstanding, one class at a time, offers only the musical answers —
// a new piece (and, separately, whether this class taught it), a misspelling
// of a registered piece, or leave it — shows exactly what that will change and
// the class roster it leaves, and applies only after Confirm. Every answer goes
// to the NAS as JSON data; nothing is typed, no path, no CSV, no Terminal.
// Built by `setar-operator.sh install`.

import AppKit
import Foundation

let resources = Bundle.main.resourceURL!.appendingPathComponent("setar-operator.sh").path

/// Run one operator command with `input` as JSON on stdin; the JSON it prints.
func op(_ command: String, _ input: [String: Any]? = nil) -> [String: Any] {
  let p = Process()
  p.executableURL = URL(fileURLWithPath: "/bin/sh")
  p.arguments = [resources, command]
  let inPipe = Pipe(), outPipe = Pipe()
  p.standardInput = inPipe
  p.standardOutput = outPipe
  p.standardError = FileHandle.nullDevice
  do { try p.run() } catch { return ["refused": true, "error": "The operator could not start: \(error.localizedDescription)"] }
  if let input, let data = try? JSONSerialization.data(withJSONObject: input) { inPipe.fileHandleForWriting.write(data) }
  try? inPipe.fileHandleForWriting.close()
  let data = outPipe.fileHandleForReading.readDataToEndOfFile()
  p.waitUntilExit()
  let line = String(decoding: data, as: UTF8.self).split(separator: "\n").last.map(String.init) ?? ""
  guard let obj = (try? JSONSerialization.jsonObject(with: Data(line.utf8))) as? [String: Any] else {
    return ["refused": true, "error": p.terminationStatus == 255 ? "The NAS could not be reached, or it refused this Mac's login. Nothing was changed." : "The NAS gave no answer this action understands. Nothing was changed."]
  }
  return obj
}

/// One dialog; returns the index of the button pressed (first = 0).
@discardableResult
func ask(_ title: String, _ text: String, _ buttons: [String], accessory: NSView? = nil) -> Int {
  let a = NSAlert()
  a.messageText = title
  a.informativeText = text
  for b in buttons { a.addButton(withTitle: b) }
  a.accessoryView = accessory
  NSApp.activate(ignoringOtherApps: true)
  return a.runModal().rawValue - NSApplication.ModalResponse.alertFirstButtonReturn.rawValue
}

func failed(_ r: [String: Any]) -> Bool {
  if let e = r["error"] as? String { ask("Setar classes", e, ["OK"]); return true }
  return false
}

func publicationLine(_ p: [String: Any]?) -> String {
  switch p?["state"] as? String {
  case "confirmed": return "Published — your devices pick it up at their next Refresh."
  case "filed-unconfirmed": return "Saved on the NAS, but its publication is not confirmed yet. Open Setar classes again to retry publishing it — nothing else is redone."
  case "interrupted": return "An earlier change did not finish. Nothing new is applied until it is put back (rollback)."
  default: return ""
  }
}

/// Preview, show the effect and the roster, then apply on Confirm.
func confirmAndApply(_ decision: [String: Any]) {
  let preview = op("preview", decision)
  if failed(preview) { return }
  guard let id = preview["id"] as? String else { return }
  var text = ((preview["lines"] as? [String]) ?? []).joined(separator: "\n")
  if let roster = preview["roster"] as? [String] { text += "\n\nThe class roster will be: \(roster.isEmpty ? "(none named)" : roster.joined(separator: ", "))" }
  guard ask("Confirm this change?", text, ["Confirm", "Cancel"]) == 0 else { return }
  let out = op("apply", ["decision": decision, "previewId": id, "requestId": UUID().uuidString])
  if failed(out) { return }
  ask("Done", publicationLine(out["publication"] as? [String: Any]), ["OK"])
}

func run() {
  // A publication left unconfirmed comes first: only a retry may follow it.
  let status = op("status")
  if (status["state"] as? String) == "filed-unconfirmed" {
    if ask("A change is waiting to be published", publicationLine(status), ["Retry publishing", "Not now"]) == 0 {
      let r = op("retry")
      if !failed(r) { ask("Setar classes", publicationLine(r["publication"] as? [String: Any]), ["OK"]) }
    }
    return
  }
  let open = op("outstanding")
  if failed(open) { return }
  let classes = open["classes"] as? [[String: Any]] ?? []
  let registered = open["registered"] as? [String] ?? []
  if classes.isEmpty {
    ask("Nothing needs a decision", "Every class file names a piece the archive knows. New files follow by themselves once the NAS job runs and you Refresh.", ["OK"])
    return
  }
  for c in classes {
    let n = c["session"] as? Int ?? 0
    for name in c["newNames"] as? [[String: Any]] ?? [] {
      let key = name["name"] as? String ?? ""
      let files = (name["files"] as? [String] ?? []).joined(separator: "\n")
      let choice = ask("Class \(n): “\(key)”", "No registered piece has this name. The file:\n\(files)\n\nWhat is it?", ["A new piece", "A misspelling of a piece…", "Leave it for now"])
      if choice == 0 {
        let taught = NSButton(checkboxWithTitle: "Class \(n) taught this piece", target: nil, action: nil)
        guard ask("Register “\(key)”", "It is registered exactly as the files spell it. Say separately whether class \(n) taught it — registering alone changes no roster.", ["Continue", "Cancel"], accessory: taught) == 0 else { continue }
        var d: [String: Any] = ["kind": "new-piece", "piece": key, "inClass": n]
        if taught.state == .on { d["taughtInClass"] = n }
        confirmAndApply(d)
      } else if choice == 1 {
        let menu = NSPopUpButton(frame: NSRect(x: 0, y: 0, width: 320, height: 26), pullsDown: false)
        menu.addItems(withTitles: registered)
        guard ask("Which piece did the file mean?", "The file is renamed to name it — its role and type kept, its bytes untouched.", ["Continue", "Cancel"], accessory: menu) == 0,
          let to = menu.titleOfSelectedItem, let file = (name["files"] as? [String])?.first
        else { continue }
        confirmAndApply(["kind": "correction", "file": file, "to": to])
      }
    }
    for demo in c["unnamedDemos"] as? [[String: Any]] ?? [] {
      let roster = (demo["roster"] as? [String] ?? []).joined(separator: ", ")
      ask("Class \(n): an unnamed demonstration", "It stays with the class, usable as it is. Its roster now: \(roster.isEmpty ? "(none named)" : roster). Say which pieces the class taught only if you are sure — Refresh shows it either way.", ["OK"])
    }
  }
}

let app = NSApplication.shared
app.setActivationPolicy(.regular)
run()
