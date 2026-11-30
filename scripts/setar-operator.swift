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
// what is left (a publication-only retry), never the change again; a second
// change is never sent while one is unanswered. After every change it reads
// what is outstanding AGAIN — an answer can move the next question's premise.
// Built by `setar-operator.sh install`.

import AppKit
import Foundation

let resources = Bundle.main.resourceURL!.appendingPathComponent("setar-operator.sh").path
let support = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/PracticeCompass")
var destination = ""
let pendingFile = support.appendingPathComponent("setar-operator-pending.json")

/// Run one operator command with `input` as JSON on stdin; the JSON it prints.
/// A MUTATING command whose answer is lost or unreadable is reported as
/// unknown — it may have been made — never as "nothing was changed".
func op(_ command: String, _ input: [String: Any]? = nil, mutating: Bool = false) -> [String: Any] {
  let p = Process()
  p.executableURL = URL(fileURLWithPath: "/bin/sh")
  p.arguments = [resources, command, destination]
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
  case "rolled-back": return "Put back — that change is no longer in the archive."
  case "superseded": return "It was settled before a later change was made."
  default: return ""
  }
}

// --- the one request whose answer may not have come back --------------------

func notePending(_ request: [String: Any]) throws {
  let fm = FileManager.default
  try fm.createDirectory(at: support, withIntermediateDirectories: true)
  let tmp = support.appendingPathComponent(UUID().uuidString)
  try JSONSerialization.data(withJSONObject: request).write(to: tmp, options: .withoutOverwriting)
  defer { try? fm.removeItem(at: tmp) }
  let handle = try FileHandle(forWritingTo: tmp)
  try handle.synchronize()
  try handle.close()
  // Exclusive publication: another running copy may already own the note.
  try fm.linkItem(at: tmp, to: pendingFile)
}
func pending() throws -> [String: Any]? {
  do {
    let data = try Data(contentsOf: pendingFile)
    guard let note = try JSONSerialization.jsonObject(with: data) as? [String: Any],
          note["requestId"] is String, note["previewId"] is String else { throw CocoaError(.fileReadCorruptFile) }
    return note
  } catch let error as CocoaError where error.code == .fileReadNoSuchFile { return nil }
}
func clearPending() throws { try FileManager.default.removeItem(at: pendingFile) }

/// What one answer led to: the next question is asked only after a DEFINITE one.
enum Outcome { case applied, cancelled, failed, unknown }

/// Put an interrupted change back, on Confirm — the writer's own rollback.
func offerRollback(_ status: [String: Any]) {
  guard ask("An earlier change did not finish", "Nothing new can be applied until it is put back. Putting it back restores the files and declarations exactly as they were before it.", ["Put it back", "Not now"]) == 0 else { return }
  guard let journal = status["journal"] as? String else { return }
  let r = op("rollback-change", ["journal": journal], mutating: true)
  if !failed(r) { ask("Setar classes", "Put back. \(publicationLine(r["publication"] as? [String: Any]))", ["OK"]) }
}

/// Preview, show the effect and the roster, then apply on Confirm. One change
/// is in flight at a time: an earlier one whose answer never came is inspected
/// on the next launch, and its note is never overwritten.
func confirmAndApply(_ decision: [String: Any]) -> Outcome {
  if FileManager.default.fileExists(atPath: pendingFile.path) {
    ask("An earlier change is still unanswered", "Open Setar classes again: it looks on the NAS first and does only what is left. Nothing was sent.", ["OK"])
    return .unknown
  }
  let preview = op("preview", decision)
  if failed(preview) { return .failed }
  guard let id = preview["id"] as? String else { return .failed }
  var text = ((preview["lines"] as? [String]) ?? []).joined(separator: "\n")
  if let roster = preview["roster"] as? [String] { text += "\n\nThe class roster will be: \(roster.isEmpty ? "(none named)" : roster.joined(separator: ", "))" }
  guard ask("Confirm this change?", text, ["Confirm", "Cancel"]) == 0 else { return .cancelled }
  let request: [String: Any] = ["decision": decision, "previewId": id, "requestId": UUID().uuidString]
  do { try notePending(["previewId": id, "requestId": request["requestId"]!, "destination": destination]) }
  catch { ask("Change not sent", "This Mac could not keep the recovery note. Check the PracticeCompass support folder and reopen Setar classes.", ["OK"]); return .failed }
  let out = op("apply", request, mutating: true)
  // A lost reply keeps the note — the next launch inspects THAT request — and ends this visit.
  if out["unknown"] as? Bool == true { _ = failed(out); return .unknown }
  if failed(out) { return .unknown }
  guard out["journalId"] as? String == id || out["status"] as? String == "unchanged" else { return .unknown }
  if (out["publication"] as? [String: Any])?["state"] as? String == "filed-unconfirmed" {
    ask("Publication pending", publicationLine(out["publication"] as? [String: Any]), ["OK"])
    return .unknown
  }
  do { try clearPending() } catch { ask("Recovery note kept", error.localizedDescription, ["OK"]); return .unknown }
  ask("Done", publicationLine(out["publication"] as? [String: Any]), ["OK"])
  return .applied
}

/// A pop-up of the registry's own pieces — never typed, never guessed.
func piecePicker(_ registered: [String]) -> NSPopUpButton {
  let menu = NSPopUpButton(frame: NSRect(x: 0, y: 0, width: 320, height: 26), pullsDown: false)
  menu.addItems(withTitles: registered)
  return menu
}

/// "Which piece did class n teach?" → the class's WHOLE roster with it added, shown before Confirm.
func answerRoster(_ n: Int, roster: [String], piece: String?, registered: [String]) -> Outcome {
  var chosen = piece
  if chosen == nil {
    let menu = piecePicker(registered.filter { !roster.contains($0) })
    guard ask("Which piece did class \(n) teach?", "It is added to class \(n)'s roster; the roster it leaves is shown before anything is written.", ["Continue", "Cancel"], accessory: menu) == 0 else { return .cancelled }
    chosen = menu.titleOfSelectedItem
  }
  guard let p = chosen else { return .cancelled }
  return confirmAndApply(["kind": "roster", "session": n, "pieces": roster + [p]])
}

/// One outstanding musical question, named so a "leave it for now" holds for this visit.
struct Question {
  let id: String
  let ask: () -> Outcome
}

/// Every question the NAS's CURRENT outstanding list holds, class by class.
func questions(_ open: [String: Any]) -> [Question] {
  let registered = open["registered"] as? [String] ?? []
  var out: [Question] = []
  for c in open["classes"] as? [[String: Any]] ?? [] {
    let n = c["session"] as? Int ?? 0
    let roster = c["roster"] as? [String] ?? []
    for name in c["newNames"] as? [[String: Any]] ?? [] {
      let key = name["name"] as? String ?? ""
      let files = name["files"] as? [String] ?? []
      out.append(Question(id: "new:\(n):\(key)") {
        let choice = ask("Class \(n): “\(key)”", "No registered piece has this name. The file\(files.count == 1 ? "" : "s"):\n\(files.joined(separator: "\n"))\n\nWhat is it?", ["A new piece", "A misspelling of a piece…", "Leave it for now"])
        if choice == 0 {
          var d: [String: Any] = ["kind": "new-piece", "piece": key, "inClass": n]
          if !(c["unnamedDemos"] as? [[String: Any]] ?? []).isEmpty {
            let taught = NSButton(checkboxWithTitle: "Class \(n) taught this piece", target: nil, action: nil)
            guard ask("Register “\(key)”", "An unnamed demonstration stays with its class unless you choose to add the piece to the roster.", ["Continue", "Cancel"], accessory: taught) == 0 else { return .cancelled }
            if taught.state == .on { d["taughtInClass"] = n }
          }
          return confirmAndApply(d)
        }
        guard choice == 1 else { return .cancelled }
        let menu = piecePicker(registered)
        guard ask("Which piece did the file\(files.count == 1 ? "" : "s") mean?", "Each file is renamed to name it — its role, part number and type kept, its bytes untouched. Each rename is shown and confirmed on its own.", ["Continue", "Cancel"], accessory: menu) == 0,
          let to = menu.titleOfSelectedItem
        else { return .cancelled }
        guard let file = files.first else { return .cancelled }
        // Each correction changes the outstanding list. Read it again before another choice.
        return confirmAndApply(["kind": "correction", "file": file, "to": to])
      })
    }
    // A registered piece the class's files show but its roster does not list.
    for gap in c["rosterGaps"] as? [[String: Any]] ?? [] where !(c["unnamedDemos"] as? [[String: Any]] ?? []).isEmpty {
      let piece = gap["piece"] as? String ?? ""
      let files = (gap["files"] as? [String] ?? []).joined(separator: "\n")
      out.append(Question(id: "gap:\(n):\(piece)") {
        guard ask("Class \(n): “\(piece)”", "This class's files show this registered piece, but its roster does not list it:\n\(files)\n\nDid class \(n) teach it?", ["Yes — add it to the roster", "Leave it for now"]) == 0 else { return .cancelled }
        return answerRoster(n, roster: roster, piece: piece, registered: registered)
      })
    }
    // An unnamed demonstration: attributed by the roster, so the one musical answer is the roster.
    for demo in c["unnamedDemos"] as? [[String: Any]] ?? [] {
      let file = demo["file"] as? String ?? ""
      let current = demo["roster"] as? [String] ?? []
      out.append(Question(id: "demo:\(n):\(file)") {
        guard ask("Class \(n): an unnamed demonstration", "\(file)\n\nIt stays with the class, usable as it is. The class roster now: \(current.isEmpty ? "(none named)" : current.joined(separator: ", ")). Say which piece the class taught only if you are sure.", ["Leave it with the class", "Class \(n) taught a piece…"]) == 1 else { return .cancelled }
        return answerRoster(n, roster: roster, piece: nil, registered: registered)
      })
    }
  }
  return out
}

/// What the NAS knows of the last change, whoever made it — asked before EVERY
/// question, because the writer applies nothing over an unpublished or an
/// unfinished change: those come first. True when questions may follow.
func lastChangeSettled() -> Bool {
  let status = op("status")
  if failed(status) { return false }
  switch status["state"] as? String {
  case "not-established":
    ask("Setar classes is not set up yet", "This Mac's configuration names a private state folder that is not established for this archive. Install the action again (setar-operator.sh install); nothing was changed.", ["OK"])
    return false
  case "interrupted":
    offerRollback(status)
    return false
  case "filed-unconfirmed":
    if ask("A change is waiting to be published", publicationLine(status), ["Finish publishing", "Not now"]) == 0 {
      guard let journal = status["journal"] as? String else { return false }
      let r = op("retry", ["journal": journal], mutating: true)
      if failed(r) { return false }
      ask("Setar classes", publicationLine(r["publication"] as? [String: Any]), ["OK"])
      return (r["publication"] as? [String: Any])?["state"] as? String == "confirmed"
    }
    return false
  default: return true
  }
}

func run() throws {
  try FileManager.default.createDirectory(at: support, withIntermediateDirectories: true)
  let fd = Darwin.open(support.appendingPathComponent("setar-operator.lock").path, O_CREAT | O_RDWR | O_NOFOLLOW, 0o600)
  guard fd >= 0 else { throw CocoaError(.fileWriteNoPermission) }
  defer { Darwin.close(fd) }
  guard flock(fd, LOCK_EX | LOCK_NB) == 0 else { ask("Setar classes is already open", "Finish the change in the other window.", ["OK"]); return }
  let identity = op("destination")
  guard !failed(identity), let target = identity["destination"] as? String else { return }
  destination = target
  // 1. A change whose answer never came back: inspect it before anything else.
  //    Only an answer ABOUT that request settles it — a refused handshake or a
  //    lost reply inspected nothing, so the note stays for the next launch.
  if let request = try pending() {
    guard request["destination"] as? String == destination else {
      ask("Recovery needs its original archive", "Restore the connection used for the pending change. For a note from the previous version, use its kept app to finish recovery.", ["OK"])
      return
    }
    let r = op("resume", ["requestId": request["requestId"] ?? "", "previewId": request["previewId"] ?? ""], mutating: true)
    guard let resumed = r["resumed"] as? String else {
      if !failed(r) { ask("Setar classes", "The NAS did not say what became of your last change. Nothing was changed; open Setar classes again to look once more.", ["OK"]) }
      return
    }
    if resumed == "still-unconfirmed" { ask("Publication pending", publicationLine(r["publication"] as? [String: Any]), ["OK"]); return }
    if resumed != "interrupted" { try clearPending() }
    switch resumed {
    case "not-applied": ask("Your last change was not made", "The NAS has no record of it, so nothing was changed. You can decide it again now.", ["OK"])
    case "interrupted": offerRollback(r); return
    // A retried publication answers under `publication`; an inspection, at the top level.
    default: ask("Your last change", publicationLine((r["publication"] as? [String: Any]) ?? r), ["OK"])
    }
  }
  // 2. The classes' questions, one at a time — read AGAIN from the NAS after
  //    every change, because an answer can move the premise of the next (a
  //    piece registered in one class is a roster question in another, never a
  //    second registration), and only while the last change is settled. A
  //    question left for now stays left this visit.
  var leftForNow = Set<String>()
  var answered = 0
  while true {
    guard lastChangeSettled() else { return }
    let open = op("outstanding")
    if failed(open) { return }
    guard let q = questions(open).first(where: { !leftForNow.contains($0.id) }) else {
      if answered == 0 && leftForNow.isEmpty {
        ask("Nothing needs a decision", "Every class file names a piece the archive knows. New files follow by themselves once the NAS job runs and you Refresh.", ["OK"])
      } else if !leftForNow.isEmpty {
        ask("That is all for now", "\(leftForNow.count) question\(leftForNow.count == 1 ? " is" : "s are") left for another time; the class material stays usable.", ["OK"])
      }
      return
    }
    switch q.ask() {
    case .applied: answered += 1
    case .unknown: return
    case .cancelled, .failed: leftForNow.insert(q.id)
    }
  }
}

// An app and its pinned release change as one filesystem operation. The
// previous bundle survives at the candidate's old path after a swap.
if CommandLine.arguments.count == 4 && CommandLine.arguments[1] == "--switch-app" {
  let src = CommandLine.arguments[2], dst = CommandLine.arguments[3]
  let flags = FileManager.default.fileExists(atPath: dst) ? RENAME_SWAP : RENAME_EXCL
  exit(renamex_np(src, dst, UInt32(flags)) == 0 ? 0 : 1)
}

let app = NSApplication.shared
app.setActivationPolicy(.regular)
do { try run() } catch { ask("Recovery note needs attention", error.localizedDescription, ["OK"]) }
