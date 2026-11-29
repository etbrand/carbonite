"""The Python functions render what the R package does, and send the same
update messages (tests/golden/, made by make.R from cases.json): the browser
side (srcjs/) is shared, and relies on both. Markup is compared as parsed
trees, so attribute order and how a bare attribute is written (`disabled` or
`disabled=""`) don't matter; messages as JSON."""

from __future__ import annotations

import json
from html.parser import HTMLParser
from pathlib import Path

import pytest
from htmltools import TagList, tags
from shiny.module import ResolvedId
from shiny.session import session_context

import shiny_carbonite as sc

GOLDEN = Path(__file__).parent / "golden"
CASES = json.loads((GOLDEN / "cases.json").read_text(encoding="utf-8"))
VOID = {"meta", "link", "br", "img", "input", "hr", "path", "circle", "rect", "polygon"}

# R's argument names where Python's differ
R_NAMES = {"inputId": "id", "input_id": "id", "outputId": "id"}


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


def as_py(value):
    """A cases.json value as Python: the stand-ins make.R turns into R values
    (see there), in Python's form."""
    if isinstance(value, list):
        return [as_py(item) for item in value]
    if not isinstance(value, dict):
        return value
    if "carbon_icon" in value:
        return sc.carbon_icon(value["carbon_icon"])
    if "named" in value:
        # R's c(label = value) is Shiny for Python's {value: label}
        return {item: label for label, item in value["named"].items()}
    if "list" in value:
        return {key: as_py(item) for key, item in value["list"].items()}
    if "data_frame" in value:
        return value["data_frame"]
    if "tag" in value:
        return getattr(tags, value["tag"])(value["text"])
    if "call" in value:
        return call(getattr(sc, value["call"]), value["args"])
    return {key: as_py(item) for key, item in value.items()}


def python_args(args: dict) -> dict:
    return {R_NAMES.get(name, name): as_py(value) for name, value in args.items() if name != "..."}


def call(function, args: dict):
    """Call with cases.json arguments: "..." holds positional ones."""
    return function(*[as_py(value) for value in args.get("...", [])], **python_args(args))


class FakeSession:
    """Records what update functions send, as make.R's fake session does."""

    def __init__(self):
        self.ns = ResolvedId("")
        self.messages = []

    def send_input_message(self, id, message):
        self.messages.append({"type": "input", "id": id, "message": message})

    def _send_message_sync(self, message):
        for name, body in message["custom"].items():
            self.messages.append({"type": "custom", "name": name, "message": body})


MARKUP = [case for case in CASES if not case.get("update")]
UPDATES = [case for case in CASES if case.get("update")]


def _function(case):
    return getattr(sc, case.get("py", case["r"]))


@pytest.mark.parametrize("case", MARKUP, ids=[case["name"] for case in MARKUP])
def test_same_markup_as_r(case):
    expected = (GOLDEN / f"{case['name']}.html").read_text(encoding="utf-8")
    rendered = TagList(call(_function(case), case.get("py_args", case["args"]))).render()["html"]

    assert tree(rendered) == tree(expected)


@pytest.mark.parametrize("case", UPDATES, ids=[case["name"] for case in UPDATES])
def test_same_update_messages_as_r(case):
    expected = json.loads((GOLDEN / f"{case['name']}.json").read_text(encoding="utf-8"))
    session = FakeSession()
    with session_context(session):
        call(_function(case), case.get("py_args", case["args"]))

    # As the browser receives them
    assert json.loads(json.dumps(session.messages)) == expected
