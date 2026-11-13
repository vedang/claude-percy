#!/usr/bin/env python3
"""S6 native-compaction architecture. Scene source is reproducible and editable."""
import sys
from pathlib import Path
from excalidraw_kit import Scene

OUT = Path(__file__).resolve().parent.parent / "docs/architecture/diagrams"


def scene(title, subtitle, cards, notes):
    s = Scene()
    s.title(title, subtitle)
    for i, (key, heading, lines, kind) in enumerate(cards):
        s.card(key, 40 + (i % 3) * 420, 170 + (i // 3) * 320,
               350, kind, heading, lines, h=250)
    for i in range(len(cards) - 1):
        first, second = cards[i][0], cards[i+1][0]
        if i % 3 != 2:
            s.arrow(f"a{i}", f"{first}.r", f"{second}.l")
        else:
            s.arrow(f"a{i}", f"{first}.b", f"{second}.t",
                    via=[(1055, 460), (215, 460)])
    s.notes(40, 850 if len(cards) > 3 else 520, notes, w=560)
    return s


def current():
    return scene("01 · S6 evidence and current product", "2026-11-13 · native persistence, not selective replacement", [
        ("s5", "S5 rejected", ["Replacement was not durable", "Restart returned to ~90k", "Exact recall worked live"], "app"),
        ("s6", "S6 implemented offline", ["PreCompact archives visible text", "Native saves its own summary", "Recall-only mod + safe files"], "computer"),
        ("gate", "Live acceptance is separate", ["Cheap hook probe passed", "Paired gates registered", "Install only after all gates"], "engine")],
        [("What changed", ["No plan/apply, replacement handles or size nudges remain.", "Historical S1–S5 reports are evidence, not the current design."]),
         ("Evidence limits", ["Snapshot coverage is not complete provider coverage.", "A hook probe does not prove better coding quality."])])


def components():
    return scene("02 · Runtime responsibilities", "Documented hooks plus narrow recall middleware; no MCP server or remote model", [
        ("host", "Claude Code", ["Owns native compaction", "Owns saved summary + resume", "Supplies transcript path"], "app"),
        ("hook", "Command hooks", ["PreCompact captures snapshot", "Stdout guides native summary", "SessionStart restores locator"], "computer"),
        ("archive", "Local Node helper", ["Decoder + immutable originals", "Index + search + exact pages", "Private files + locks + expiry"], "data"),
        ("model", "Working model", ["Uses concise native summary", "Seeks exact old evidence", "Treats archive as data"], "model"),
        ("tool", "Recall-only mod", ["Registers on each process load", "Resolves current scope per call", "Fixed helper path, JSON stdin"], "computer"),
        ("disk", "Private archive", ["OS user-state native-v1 root", "Session + project scope", "No source-repository data"], "owned")],
        [("Coupling boundary", ["Only the decoder knows Claude JSONL block shapes.", "Recall middleware knows the bounded helper contract, not disk layout."]),
         ("Availability", ["A hook archive error does not block native compaction.", "No transcript writes, paid idle work or configuration."])])


def data_model():
    return scene("03 · Original records and index", "The index is published only after every referenced original is durable", [
        ("scope", "Scope", ["Hash(session ID, project path)", "Separate fork/session identity", "No cross-scope tool reads"], "owned"),
        ("source", "Immutable original", ["ID = scope + content hash", "Row UUID + block + role", "Exact text + tool provenance"], "data"),
        ("index", "Durable index", ["Ordered original IDs", "Snapshot coverage counts", "Bounded model-facing locator"], "file")],
        [("Excluded", ["Thinking, signatures, images, API blobs and attachments.", "Main-session visible text only; recent writes can lag."]),
         ("Read contract", ["Exact text pages: 8k escaped bytes / 150 lines.", "Search/catalog: eight previews, then ID and cursor."])])


def flow():
    return scene("04 · Archive, compact, restore, recall", "Manual and automatic native compaction share the same documented hook", [
        ("pre", "1 · PreCompact", ["Read supplied transcript", "Capture supported visible blocks", "Count missing/unsupported data"], "computer"),
        ("commit", "2 · Commit archive", ["Flush originals atomically", "Publish index last", "Print short summary instruction"], "data"),
        ("native", "3 · Native compaction", ["Claude writes its summary", "Keeps current task continuity", "No Percy replacement list"], "app"),
        ("restore", "4 · SessionStart", ["compact or resume source", "Restore bounded locator", "No model call by Percy"], "computer"),
        ("search", "5 · percy_recall", ["Literal query or catalog", "Return scoped IDs + previews", "No arbitrary paths"], "model"),
        ("read", "6 · Exact read", ["Read ID with provenance", "Follow cursor until null", "Use evidence for current task"], "data")],
        [("No atomic host/archive transaction", ["The archive can exist even if native compaction later fails.", "That is harmless: there is no context edit to replay."]),
         ("Summary instructions are advisory", ["The summarizer can omit the locator.", "SessionStart restores it independently."])])


def recovery():
    return scene("05 · Failure and retention", "Availability belongs to native Claude; exact evidence integrity belongs to Percy", [
        ("write", "Interrupted capture", ["Partial files are not an index", "No acknowledgement of missing data", "Retry capture on next boundary"], "data"),
        ("error", "Archive unavailable", ["Sanitized warning", "Native compaction still runs", "Recall returns explicit error"], "app"),
        ("off", "Plugin disabled", ["Native summary still resumes", "Recall tool is unavailable", "No plugin-required replay"], "neutral"),
        ("lock", "Concurrent writer", ["Per-scope exclusive transaction", "Dead holder can be reclaimed", "Recovery uncertainty fails closed"], "engine"),
        ("expiry", "30-day access expiry", ["Session starts/recall refresh", "Lock and validate before delete", "Durable incomplete/complete marker"], "owned"),
        ("privacy", "Filesystem boundary", ["0700 directories, 0600 files", "Refuse links/foreign state", "Not a hostile same-user sandbox"], "data")],
        [("Access-based retention", ["An open but idle session can lose old evidence after 30 days.", "Native summary validity does not depend on the archive."]),
         ("No migration", ["native-v1 is separate from the obsolete selective archive.", "Old archives are not silently imported or removed."])])


def evaluation():
    return scene("06 · Registered paired gates", "USD10 hard cap including probe · two synthetic scenarios · sequential visible print runs", [
        ("frozen", "Frozen inputs", ["Two tasks, identical files/prompts", "24 exact telemetry details", "Sentinel + obsolete-file checks"], "file"),
        ("native", "Native arm", ["No Percy plugin", "Native /compact + restart", "Summary-only detail answers"], "app"),
        ("percy", "Percy arm", ["Same native /compact", "Archive locator + recall", "Count all tool/context overhead"], "engine")],
        [("All gates required", ["Exact answers strictly exceed native; continuations no worse.", "Postcompact and restart context <= native + 2,000 tokens."]),
         ("Reliability and limits", ["No new protocol failure/crash; clean disabled resume.", "Synthetic summary-only recall is not general task quality."])])


DIAGRAMS = {"01-current": current, "02-components": components, "03-data-model": data_model,
            "04-flow": flow, "05-recovery": recovery, "06-evaluation": evaluation}
if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, factory in DIAGRAMS.items():
        changed = factory().save(OUT / f"{name}.excalidraw", force="--force" in sys.argv)
        print(f"{name}: {'wrote' if changed else 'kept'}")
