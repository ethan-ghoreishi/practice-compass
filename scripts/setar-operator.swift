// "Setar classes" — the Mac action for the decisions a filename cannot make.
//
// It asks the NAS (through setar-operator.sh, bundled beside this binary)
// what is outstanding, one class at a time, and offers only the musical
// answers: a new piece (and, separately, whether this class taught it), a
// misspelling of a registered piece, which registered pieces a class taught,
// or leave it. It shows exactly what an answer will change and the class
// roster it leaves, and applies only after Confirm. Every answer goes to the
// NAS as JSON data; nothing is typed, no path, no CSV, no Terminal.
//
// A change whose reply never came back is NOT "nothing changed": it is
// unknown until inspected. Before each change the request is noted on this
// Mac; the next launch inspects that request on the NAS first and does only
// what is left (a publication-only retry), never the change again.
// Built by `setar-operator.sh install`.

import AppKit
import Foundation

let resources = Bundle.main.resourceURL!.appendingPathComponent("setar-operator.sh").path
let support = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/PracticeCompass")
let pendingFile = support.appendingPathComponent("setar-operator-pending.json")

/// Run one operator command with `input` as JSON on stdin; the JSON it prints.
/// A MUTATING command whose answer is lost or unreadable is reported as
/// unknown — it may have been made — never as "nothing was changed".
func op(_ command: String, _ input: [String: Any]? = nil, mutating: Bool = false) -> [String: Any] {
  let p = Process()
  p.executableURL = URL(fileURLWithPath: "/bin/sh")
  p.arguments = [resources, command]
  let inPipe = Pipe(), outPipe = Pipe()
  p.standardInput = inPipe
  p.standardOutput = outPipe
  p.standardError = FileHandle.nullDevice
  do { try p.run() } catch { return ["refused": true, "error": "The operator could not start: \(error.localizedDescription). Nothing was changed."] }
  if let input, let data = try? JSONSerialization.data(withJSONObject: input) { inPipe.fileHandleForWriting.write(data) }
  try? inPipe.fileHandleForWriting.close()
  let data = outPipe.fileHandleForReading.readDataToEndOfFile()
  p.waitUntilExit()
  let line = String(decoding: data, as: UTF8.self).split(separator: "\n").last.map(String.init) ?? ""
  guard let obj = (try? JSONSerialization.jsonObject(with: Data(line.utf8))) as? [String: Any] else {
    if mutating {
      return ["unknown": true, "error": "The NAS did not answer, so whether this change was made is not known. Open Setar classes again: it looks on the NAS first and does only what is left."]
    }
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
  case "filed-unconfirmed": return "Saved on the NAS, but its publication is not confirmed yet. Open Setar classes again to finish publishing it — nothing else is redone."
  case "interrupted": return "An earlier change did not finish. Nothing new is applied until it is put back."
  case "nothing-to-publish": return "Nothing needed publishing."
  default: return ""
  }
}

// --- the one request whose answer may not have come back --------------------

func notePending(_ request: [String: Any]) {
  try? FileManager.default.createDirectory(at: support, withIntermediateDirectories: true)
  if let data = try? JSONSerialization.data(withJSONObject: request) { try? data.write(to: pendingFile, options: .atomic) }
}
func pending() -> [String: Any]? {
  guard let data = try? Data(contentsOf: pendingFile) else { return nil }
  return (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
}
func clearPending() { try? FileManager.default.removeItem(at: pendingFile) }

/// A definite answer (made, refused, or found on inspection) clears the note; an unknown one keeps it.
func settled(_ r: [String: Any]) -> Bool {
  if r["unknown"] as? Bool == true { _ = failed(r); return false }
  clearPending()
  return !failed(r)
}

/// Put an interrupted change back, on Confirm — the writer's own rollback.
func offerRollback(_ status: [String: Any]) {
  guard ask("An earlier change did not finish", "Nothing new can be applied until it is put back. Putting it back restores the files and declarations exactly as they were before it.", ["Put it back", "Not now"]) == 0 else { return }
  let r = op("rollback-change", mutating: true)
  if settled(r) { ask("Setar classes", "Put back. \(publicationLine(r["publication"] as? [String: Any]))", ["OK"]) }
}

/// Preview, show the effect and the roster, then apply on Confirm.
func confirmAndApply(_ decision: [String: Any]) {
  let preview = op("preview", decision)
  if failed(preview) { return }
  guard let id = preview["id"] as? String else { return }
  var text = ((preview["lines"] as? [String]) ?? []).joined(separator: "\n")
  if let roster = preview["roster"] as? [String] { text += "\n\nThe class roster will be: \(roster.isEmpty ? "(none named)" : roster.joined(separator: ", "))" }
  guard ask("Confirm this change?", text, ["Confirm", "Cancel"]) == 0 else { return }
  let request: [String: Any] = ["decision": decision, "previewId": id, "requestId": UUID().uuidString]
  notePending(request)
  let out = op("apply", request, mutating: true)
  if settled(out) { ask("Done", publicationLine(out["publication"] as? [String: Any]), ["OK"]) }
}

/// A pop-up of the registry's own pieces — never typed, never guessed.
func piecePicker(_ registered: [String]) -> NSPopUpButton {
  let menu = NSPopUpButton(frame: NSRect(x: 0, y: 0, width: 320, height: 26), pullsDown: false)
  menu.addItems(withTitles: registered)
  return menu
}

/// "Which piece did class n teach?" → the class's WHOLE roster with it added, shown before Confirm.
func answerRoster(_ n: Int, roster: [String], piece: String?, registered: [String]) {
  var chosen = piece
  if chosen == nil {
    let menu = piecePicker(registered.filter { !roster.contains($0) })
    guard ask("Which piece did class \(n) teach?", "It is added to class \(n)'s roster; the roster it leaves is shown before anything is written.", ["Continue", "Cancel"], accessory: menu) == 0 else { return }
    chosen = menu.titleOfSelectedItem
  }
  guard let p = chosen else { return }
  confirmAndApply(["kind": "roster", "session": n, "pieces": roster + [p]])
}

func run() {
  // 1. A change whose answer never came back: inspect it before anything else.
  if let request = pending() {
    let r = op("resume", ["requestId": request["requestId"] ?? "", "previewId": request["previewId"] ?? ""], mutating: true)
    guard settled(r) else { return }
    switch r["resumed"] as? String {
    case "not-applied": ask("Your last change was not made", "The NAS has no record of it, so nothing was changed. You can decide it again now.", ["OK"])
    case "interrupted": offerRollback(r); return
    default: ask("Your last change", publicationLine(r["publication"] as? [String: Any]), ["OK"])
    }
  }
  // 2. What the NAS knows of the last change, whoever made it.
  let status = op("status")
  if failed(status) { return }
  switch status["state"] as? String {
  case "not-established":
    ask("Setar classes is not set up yet", "This Mac's configuration names a private state folder that is not established for this archive. Install the action again (setar-operator.sh install); nothing was changed.", ["OK"])
    return
  case "interrupted":
    offerRollback(status)
    return
  case "filed-unconfirmed":
    if ask("A change is waiting to be published", publicationLine(status), ["Finish publishing", "Not now"]) == 0 {
      let r = op("retry", mutating: true)
      if settled(r) { ask("Setar classes", publicationLine(r["publication"] as? [String: Any]), ["OK"]) }
    }
    return
  default: break
  }
  // 3. The classes, one at a time, each decision it holds.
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
    let roster = c["roster"] as? [String] ?? []
    for name in c["newNames"] as? [[String: Any]] ?? [] {
      let key = name["name"] as? String ?? ""
      let files = name["files"] as? [String] ?? []
      let choice = ask("Class \(n): “\(key)”", "No registered piece has this name. The file\(files.count == 1 ? "" : "s"):\n\(files.joined(separator: "\n"))\n\nWhat is it?", ["A new piece", "A misspelling of a piece…", "Leave it for now"])
      if choice == 0 {
        let taught = NSButton(checkboxWithTitle: "Class \(n) taught this piece", target: nil, action: nil)
        guard ask("Register “\(key)”", "It is registered exactly as the files spell it. Say separately whether class \(n) taught it — registering alone changes no roster.", ["Continue", "Cancel"], accessory: taught) == 0 else { continue }
        var d: [String: Any] = ["kind": "new-piece", "piece": key, "inClass": n]
        if taught.state == .on { d["taughtInClass"] = n }
        confirmAndApply(d)
      } else if choice == 1 {
        let menu = piecePicker(registered)
        guard ask("Which piece did the file\(files.count == 1 ? "" : "s") mean?", "Each file is renamed to name it — its role, part number and type kept, its bytes untouched. Each rename is shown and confirmed on its own.", ["Continue", "Cancel"], accessory: menu) == 0,
          let to = menu.titleOfSelectedItem
        else { continue }
        for file in files { confirmAndApply(["kind": "correction", "file": file, "to": to]) }
      }
    }
    // A registered piece the class's files show but its roster does not list.
    for gap in c["rosterGaps"] as? [[String: Any]] ?? [] {
      let piece = gap["piece"] as? String ?? ""
      let files = (gap["files"] as? [String] ?? []).joined(separator: "\n")
      if ask("Class \(n): “\(piece)”", "This class's files show this registered piece, but its roster does not list it:\n\(files)\n\nDid class \(n) teach it?", ["Yes — add it to the roster", "Leave it for now"]) == 0 {
        answerRoster(n, roster: roster, piece: piece, registered: registered)
      }
    }
    // An unnamed demonstration: attributed by the roster, so the one musical answer is the roster.
    for demo in c["unnamedDemos"] as? [[String: Any]] ?? [] {
      let file = demo["file"] as? String ?? ""
      let current = demo["roster"] as? [String] ?? []
      if ask("Class \(n): an unnamed demonstration", "\(file)\n\nIt stays with the class, usable as it is. The class roster now: \(current.isEmpty ? "(none named)" : current.joined(separator: ", ")). Say which piece the class taught only if you are sure.", ["Leave it with the class", "Class \(n) taught a piece…"]) == 1 {
        answerRoster(n, roster: roster, piece: nil, registered: registered)
      }
    }
  }
}

let app = NSApplication.shared
app.setActivationPolicy(.regular)
run()
