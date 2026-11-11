"""Generate review scenes. Current evidence and proposed runtime stay distinct."""

import sys
from pathlib import Path

from excalidraw_kit import Scene

OUT = Path(__file__).resolve().parent.parent / "docs/architecture/diagrams"


def current():
    s = Scene()
    s.title("01 · What exists today", "Verified research and tooling only · 2026-11-11 · no production mod or model calls")
    s.zone("repo", 40, 130, 1160, 390, "claude-percy repository · current")
    s.card("tools", 80, 205, 310, "computer", "TypeScript scaffold", ["Makefile + pnpm + Vitest", "Release/version scripts", "No Next.js or server"], h=230)
    s.card("probe", 460, 205, 310, "engine", "Offline contract probe", ["session.compact handler", "Returns replacement messages", "Never load in a real session"], h=230)
    s.card("docs", 840, 205, 310, "file", "Review artifacts", ["Source-grounded research", "Proposed design + slices", "Editable diagrams + HTML"], h=230)
    s.box("cli", 460, 590, 310, 100, "Installed Claude 2.1.322\nplugin test: 1 pass", "app")
    s.arrow("test", "probe.b", "cli.t")
    s.notes(40, 750, [("Evidence boundary", ["Runner accepts a replacement list, without a fake compaction result.", "No live transcript, provider request, or resume was tested."]), ("Next decision", ["Vedang reviews this design before product slices start.", "Proposed components in later diagrams do not exist yet."])], w=560)
    return s


def components():
    s = Scene()
    s.title("02 · Proposed runtime and boundaries", "DESIGN ONLY · TypeScript mod controls compaction; a local Node helper owns durable evidence")
    s.zone("host", 40, 140, 1160, 450, "Claude Code process · same user authority")
    s.card("engine", 80, 225, 300, "app", "Claude Code", ["Owns transcript + provider", "Native compaction remains", "Retains opaque handles"], h=240)
    s.card("adapter", 460, 225, 300, "computer", "Host adapter", ["Tools + usage + nudges", "session.compact boundary", "No credentials or model API"], h=240)
    s.card("core", 840, 225, 300, "engine", "Pure projection core", ["Index + safe whole ranges", "Validate fresh plans", "Keep untouched handles"], h=240)
    s.arrow("a", "engine.r", "adapter.l")
    s.arrow("b", "adapter.r", "core.l")
    s.box("helper", 460, 650, 300, 105, "Local Node archive helper\nJSON stdin / bounded stdout", "owned")
    s.box("disk", 840, 650, 300, 105, "Private user-state files\nnot the source repository", "data")
    s.arrow("c", "adapter.b", "helper.t")
    s.arrow("d", "helper.r", "disk.l")
    s.notes(40, 820, [("Why separate the helper", ["The mod has no Node APIs; fs.write is not atomic.", "A 4 MiB key-value store cannot hold a long transcript."]), ("No hidden setup", ["Plugin install plus a detected Node runtime; no tuning keys.", "No status-line takeover, side model, or transcript-file edits."])], w=560)
    return s


def data_model():
    s = Scene()
    s.title("03 · Proposed evidence and projection", "DESIGN ONLY · immutable originals + immutable plan receipts; handles never become archive IDs")
    s.card("original", 40, 160, 350, "data", "Original text records", ["Session scope + ordinal", "Role + text + tool IDs", "Source hash + coverage flags", "No thinking in recall"], h=270)
    s.card("plan", 460, 160, 350, "owned", "Pending plan", ["Base projection digest", "Selected stable record IDs", "Notes + budget estimates", "Never stored engine handles"], h=270)
    s.card("receipt", 880, 160, 350, "owned", "Compaction receipt", ["Before / proposed digests", "Original IDs + plan ID", "Prepared / observed state", "Actual install stays host-owned"], h=270)
    s.arrow("p1", "original.r", "plan.l")
    s.arrow("p2", "plan.r", "receipt.l")
    s.box("active", 460, 530, 350, 120, "Model-visible context\nretained handles + short notes\n+ recent untouched tail", "model")
    s.arrow("p3", "receipt.b", "active.r", via=[(1055, 590)])
    s.arrow("p4", "active.l", "original.b", via=[(215, 590)], dashed=True)
    s.notes(40, 720, [("Recall is a bounded read", ["Search returns stable IDs; read returns original text with provenance.", "Archive coverage starts when observation starts, not at session birth."]), ("Crash is not acceptance", ["A prepared receipt does not prove that Claude installed a projection.", "Reconcile the next observed digest; uncertain state blocks new edits."])], w=560)
    return s


def flow():
    s = Scene()
    s.title("04 · Proposed first end-to-end slice", "DESIGN ONLY · manual collapse of one completed text-only range; tool-output trims come later")
    names = [("index", "1. Index old history\nshow stable IDs", "computer"), ("plan", "2. Working model\nwrites short note", "model"), ("archive", "3. Helper archives\noriginal evidence", "data"), ("validate", "4. Validate plan\nand fresh digest", "engine"), ("boundary", "5. Between turns\nrequest compaction", "computer"), ("install", "6. session.compact\nreturns new list", "app")]
    for i, (key, label, kind) in enumerate(names):
        x, y = 40 + (i % 3) * 430, 180 + (i // 3) * 270
        s.box(key, x, y, 350, 120, label, kind)
    s.arrow("f1", "index.r", "plan.l")
    s.arrow("f2", "plan.r", "archive.l")
    s.arrow("f3", "archive.b", "validate.t", via=[(1075, 370), (215, 370)])
    s.arrow("f4", "validate.r", "boundary.l")
    s.arrow("f5", "boundary.r", "install.l")
    s.notes(40, 690, [("Reject safely", ["Stale digest, missing originals, split tool cycle, or recent edit: no plan.", "An automatic native compaction with no valid plan proceeds normally."]), ("Prove before automatic use", ["Fresh handles come only from this compaction event.", "Manual recall must recover an exact old command after the edit."])], w=560)
    return s


def recovery():
    s = Scene()
    s.title("05 · Proposed failure and recovery boundaries", "DESIGN ONLY · preserve host availability without pretending an unconfirmed edit succeeded")
    s.box("prepared", 40, 180, 320, 120, "Evidence durable\nplan prepared", "owned")
    s.box("dispatch", 460, 180, 320, 120, "Return replacement\nat compaction boundary", "computer")
    s.box("observed", 880, 180, 320, 120, "Next context matches\nproposed digest", "engine")
    s.arrow("r1", "prepared.r", "dispatch.l")
    s.arrow("r2", "dispatch.r", "observed.l")
    s.box("uncertain", 460, 440, 320, 120, "Crash / veto / resume\nreconcile, do not replay", "app")
    s.box("native", 40, 440, 320, 120, "No valid pending plan\nleave native behavior intact", "neutral")
    s.box("recall", 880, 440, 320, 120, "Original text available\nwithin session scope", "data")
    s.arrow("r3", "dispatch.b", "uncertain.t", dashed=True)
    s.arrow("r4", "uncertain.l", "native.r", dashed=True)
    s.arrow("r5", "observed.b", "recall.t")
    s.notes(40, 680, [("Availability and integrity differ", ["Archive/write failure refuses selective edits, not user prompts.", "Never infer a successful install from a prepared receipt."]), ("Lifecycle tests are mandatory", ["Resume, clear, fork, queued input, and another mod can change history.", "No automatic replay of stale IDs; no mutation of Claude JSONL files."])], w=560)
    return s


def evaluation():
    s = Scene()
    s.title("06 · Proposed measurement plan", "DESIGN ONLY · offline structural proof first; paired native-vs-Percy continuity requires approved model runs")
    s.box("corpus", 40, 170, 340, 140, "Frozen permitted corpus\nbranching tasks + corrections\nexact commands + obsolete logs", "data")
    s.box("native", 460, 170, 340, 140, "Arm A · native /compact\nrecorded native snapshots\nno Percy archive or reminders", "app")
    s.box("percy", 880, 170, 340, 140, "Arm B · proposed mod\nsame session prefixes\nsame budget and continuation", "engine")
    s.arrow("e1", "corpus.r", "native.l")
    s.arrow("e2", "corpus.b", "percy.b", via=[(210, 370), (1050, 370)])
    s.card("metrics", 460, 450, 760, "model", "Report paired results, not only savings", ["Task continuity: forbidden action avoided; correct next step; exact evidence recovered", "Context: before / after / recalled tokens; cache misses; plan/repair overhead", "Reliability: latency; stale-plan rejections; crash recovery; unsupported content"], h=240)
    s.arrow("e3", "native.b", "metrics.t:0.22")
    s.arrow("e4", "percy.b", "metrics.t:0.78")
    s.notes(40, 770, [("What can run now", ["Offline parser/projection checks and stored native snapshots need no model.", "Without a native snapshot, mark the baseline missing, never synthesize a win."]), ("Acceptance is a later result", ["Zero protocol violations and no new forbidden-action failures.", "Continuity non-regression plus lower total context at equal task success."])], w=560)
    return s


DIAGRAMS = {"01-current": current, "02-components": components, "03-data-model": data_model,
            "04-flow": flow, "05-recovery": recovery, "06-evaluation": evaluation}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, factory in DIAGRAMS.items():
        changed = factory().save(OUT / f"{name}.excalidraw", force="--force" in sys.argv)
        print(f"{name}: {'wrote' if changed else 'kept'}")
