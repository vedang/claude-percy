# Architecture review pages

The S6 design augments native Claude Code compaction with a private evidence archive and exact recall. It replaces the selective message-list design rejected in S5. The implementation and cheap hook probe pass their offline checks. Live acceptance and installation are separate gates.

## Read the review

Open `design.html` or `architecture.html`. Both contain the S6 module contracts, data rules, failure cases and evaluation gates. Each embeds six PNGs and local JavaScript for image enlargement. They work without network access after generation.

Generated HTML pages are ignored because each can exceed 1 MB. Source HTML, editable Excalidraw scenes, PNGs and generators are tracked. Jeeves can regenerate and copy the built pages for review.

## Regenerate

Use Python 3 and Node.js 22 or later. The renderer detects Chrome, Brave or Chromium and starts an isolated headless profile. It does not attach to an existing browser session. It fetches the Excalidraw library and fonts from esm.sh. Scene content stays local.

```sh
./scripts/architecture_diagrams.py --force
./scripts/render_excalidraw.mjs docs/architecture/diagrams/*.excalidraw
./scripts/build_design.py
```

The Makefile targets are `make diagrams` and `make docs`. Without `--force`, the generator keeps existing editable scenes. After manual edits, render the files on disk.

## Diagram inventory

| Prefix | Contents |
| --- | --- |
| `01-current` | S5 rejection, S6 implementation and evidence limits |
| `02-components` | Native host, command hooks, Node helper and recall mod |
| `03-data-model` | Scoped immutable originals and durable index |
| `04-flow` | Archive, native summary, restoration, search and exact read |
| `05-recovery` | Capture failure, disabled resume, locks and expiry |
| `06-evaluation` | Registered paired gates and USD 10 budget |

Each prefix has an `.excalidraw` source and rendered `.png`. The kit and initial renderer came from the earlier reference recorded in the original design task. The S6 generator now describes the implemented native-compaction path.
