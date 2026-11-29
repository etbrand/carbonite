"""The Python functions render what the R package does (tests/golden/, made by
make.R from cases.json): the browser side (srcjs/) is shared, and relies on
the markup. Compared as parsed trees, so attribute order and how a bare
attribute is written (`disabled` or `disabled=""`) don't matter."""

from __future__ import annotations

import json
from html.parser import HTMLParser
from pathlib import Path

import pytest
from htmltools import TagList

import shiny_carbonite as sc

GOLDEN = Path(__file__).parent / "golden"
CASES = json.loads((GOLDEN / "cases.json").read_text(encoding="utf-8"))
VOID = {"meta", "link", "br", "img", "input", "hr", "path", "circle", "rect", "polygon"}

# R's argument names where Python's differ
R_NAMES = {"inputId": "id"}


class _Tree(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.root: list = []
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = (tag, sorted((name, value or "") for name, value in attrs), [])
        self.stack[-1].append(node)
        if tag not in VOID:
            self.stack.append(node[2])

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].append((tag, sorted((name, value or "") for name, value in attrs), []))

    def handle_endtag(self, tag):
        if tag not in VOID and len(self.stack) > 1:
            self.stack.pop()

    def handle_data(self, data):
        if data.strip():
            self.stack[-1].append(data.strip())


def tree(html: str) -> list:
    parser = _Tree()
    parser.feed(html)
    return parser.root


def python_args(args: dict) -> dict:
    out = {}
    for name, value in args.items():
        if isinstance(value, dict) and "carbon_icon" in value:
            value = sc.carbon_icon(value["carbon_icon"])
        out[R_NAMES.get(name, name)] = value
    return out


@pytest.mark.parametrize("case", CASES, ids=[case["name"] for case in CASES])
def test_same_markup_as_r(case):
    expected = (GOLDEN / f"{case['name']}.html").read_text(encoding="utf-8")
    rendered = TagList(getattr(sc, case["py"])(**python_args(case["args"]))).render()["html"]

    assert tree(rendered) == tree(expected)
