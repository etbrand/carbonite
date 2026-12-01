"""Tidy quartodoc's reference pages for the generated components (run after
`quartodoc build`, before `quarto render`).

Each component class is in a module of its own name, so the reference names
them `Button.Button`; show `Button`, as apps write `dc.Button`. And a
component's docstring starts with dash-generate-components' "A Button
component.": summarise it by its own first sentence instead.
"""

import re
from pathlib import Path

import dash_carbonite as dc

REFERENCE = Path(__file__).parent / "reference"


def summary(name: str) -> str:
    """The first sentence of a component's own description."""
    lines = (getattr(dc, name).__doc__ or "").splitlines()[1:]
    text = " ".join(line.strip() for line in lines if line.strip() and not line.startswith("Keyword arguments"))
    text = text.split("Keyword arguments:")[0]
    match = re.match(r"(.+?\.)(\s|$)", text)
    return (match[1] if match else text).replace("|", "\\|")


components = [path.stem.split(".")[0] for path in REFERENCE.glob("*.qmd") if re.fullmatch(r"([A-Z]\w*)\.\1", path.stem)]

for path in REFERENCE.glob("*.qmd"):
    text = path.read_text(encoding="utf-8")
    for name in components:
        # Page titles and link text, not the anchors (#dash_carbonite.X.X)
        text = text.replace(f"# {name}.{name} {{", f"# {name} {{")
        text = text.replace(f"[{name}.{name}](", f"[{name}](")
        for article in ("A", "An"):
            text = text.replace(f"| {article} {name} component. |", f"| {summary(name)} |")
            # And at the start of its page's description
            text = re.sub(rf"^{article} {name} component\.\n", "", text, flags=re.M)
    path.write_text(text, encoding="utf-8")

print(f"Tidied {len(components)} components")
