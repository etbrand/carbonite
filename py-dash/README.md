# dash-carbonite

IBM's [Carbon Design System](https://carbondesignsystem.com/) for
[Dash](https://dash.plotly.com/). dash-carbonite wraps Carbon's official web
components (`@carbon/web-components`) as Dash components.

**Status: early development.** Only `Button` and `TextInput` exist so far, and
the package isn't on PyPI yet. The R Shiny version, in
[`r-shiny/`](../r-shiny/), is complete.

```python
from dash import Dash, Input, Output, callback, html
import dash_carbonite as dc

app = Dash(__name__)
app.layout = html.Div(
    [
        dc.TextInput(id="name", label="Name"),
        dc.Button("Greet", id="greet"),
        html.P(id="greeting"),
    ]
)


@callback(Output("greeting", "children"), Input("greet", "n_clicks"), Input("name", "value"))
def greet(n_clicks, name):
    return f"Hello, {name}!" if n_clicks else ""
```

## Components

| Component | Updates | Like |
|---|---|---|
| `Button` | `n_clicks` | `html.Button` |
| `TextInput` | `value`, as the user types | `dcc.Input` |

Like `html.Button` and `dcc.Input`, a prop that isn't set in the layout
reaches callbacks as `None` until the user changes it (`n_clicks` is `None`
before the first click).

Pages use Carbon's white theme, or its dark g100 theme for viewers whose
system is set to dark mode. Choosing a theme isn't supported yet.

## Development

The components are React wrappers in `src/components/`, around the Carbon
setup shared with the R package (`../srcjs/core.js`). Python classes are
generated from them by Dash's `dash-generate-components`. You need Node.js and
[uv](https://docs.astral.sh/uv/).

```sh
cd ../srcjs && npm install   # the shared Carbon code's packages
cd ../py-dash
npm install
uv sync                      # Python environment, with Dash's dev tools
npm run build                # bundle into dash_carbonite/dist/, then generate the Python classes
npm test                     # JavaScript tests (Vitest)
uv run pytest                # browser tests (needs Chrome)
uv run python usage.py       # example app
```
