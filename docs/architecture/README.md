# Architecture review pages

The repository has a tooling scaffold and an offline capability probe, not a working compaction plugin. `01-current` shows current evidence. Every other diagram is explicitly a proposal. The detailed design names current files and proposed owners separately.

## Read the review

Open `design.html` for the full design. Open `architecture.html` for the shorter diagram guide. Both pages embed all six PNGs and use only local JavaScript for image enlargement. They work without network access after generation. Source links remain ordinary external links.

The generated pages are ignored in version control because each can exceed 1 MB. The source HTML, editable Excalidraw scenes, PNGs, and generators are tracked. Jeeves can copy the built pages for review after verifying this milestone.

## Regenerate

Use Python 3 and Node.js 22 or later. The renderer detects an installed Chrome, Brave, or Chromium browser. On this host it uses Brave. It starts an isolated headless profile. It does not attach to an existing browser session. It fetches the Excalidraw library and fonts from esm.sh. Scene content stays in the local generated page.

```sh
python3 scripts/architecture_diagrams.py --force
node scripts/render_excalidraw.mjs docs/architecture/diagrams/*.excalidraw
python3 scripts/build_design.py
```

The matching Makefile commands are `make diagrams` and `make docs`. Without `--force`, the generator preserves existing Excalidraw files so manual drawing edits survive. Render the files on disk after editing them.

The kit, renderer, and initial HTML builder came from an earlier architecture reference named in the task. The builder now embeds two pages and rejects missing images or external runtime scripts. It does not include client requirement links or a remote review toolbar.

## Diagram inventory

| File prefix | Contents | Evidence status |
| --- | --- | --- |
| `diagrams/01-current` | Current scaffold, probe, and review artifacts | Current files |
| `diagrams/02-components` | Host adapter, pure core, local archive helper | Proposed |
| `diagrams/03-data-model` | Source records, plans, receipts, projection | Proposed |
| `diagrams/04-flow` | First manual end-to-end slice | Proposed |
| `diagrams/05-recovery` | Preparation, crash uncertainty, observed state | Proposed |
| `diagrams/06-evaluation` | Paired native/Percy continuity and cost evaluation | Proposed |

Each prefix has an `.excalidraw` file and a rendered `.png`. There is no production architecture to draw beyond the scaffold and probe. Later implementation must update these diagrams rather than remove their status labels prematurely.
