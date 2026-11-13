#!/usr/bin/env python3
"""Inline PNGs in both architecture pages; adapted from an earlier builder."""

import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs/architecture"


def build(name):
    source = DOCS / f"{name}.src.html"

    def inline(match):
        path = (source.parent / match.group(1)).resolve()
        if not path.is_relative_to(DOCS):
            raise ValueError(f"image escapes architecture directory: {path}")
        data = base64.b64encode(path.read_bytes()).decode("ascii")
        return f'src="data:image/png;base64,{data}"'

    html, count = re.subn(r'src="([^"]+\.png)"', inline, source.read_text())
    if count != 6 or html.count("</body>") != 1:
        raise ValueError(f"{name}: expected six diagrams and one body, got {count}")
    if re.search(r'<(?:script|link)\b[^>]*(?:src|href)="https?://', html):
        raise ValueError("remote runtime dependency in self-contained document")
    output = DOCS / f"{name}.html"
    output.write_text(html)
    print(f"{output.relative_to(ROOT)}: {count} images, {output.stat().st_size:,} bytes")


if __name__ == "__main__":
    for page in ("architecture", "design"):
        build(page)
