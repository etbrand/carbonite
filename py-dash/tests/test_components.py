"""Browser tests: dash_carbonite components in a real Dash app, with Carbon loaded.

Run with `uv run pytest` after `npm run build`. Uses Dash's dash_duo fixture,
which drives Chrome (headless; see pyproject.toml).
"""

from dash import Dash, Input, Output, html
from dash.testing.wait import until
from selenium.webdriver.common.by import By
from selenium.webdriver.support.select import Select as SeleniumSelect

import dash_carbonite as dc


def shadow_input(dash_duo, selector):
    """The <input> inside a Carbon component's shadow root."""
    host = dash_duo.find_element(selector)
    return host.shadow_root.find_element(By.CSS_SELECTOR, "input")


def test_fonts_are_served(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(dc.Button("Go", id="go"))
    dash_duo.start_server(app)
    dash_duo.find_element("#go")

    # The CSS refers to the fonts relative to itself; fetch one the same way
    status = dash_duo.driver.execute_async_script(
        """
        const done = arguments[arguments.length - 1];
        const css = [...document.querySelectorAll("link[rel=stylesheet]")]
            .find(link => link.href.includes("dash_carbonite"));
        fetch(new URL("fonts/IBMPlexSans-Regular-Latin1.woff2", css.href))
            .then(response => done([response.status, response.headers.get("content-type")]));
        """
    )
    assert status == [200, "font/woff2"]


def shadow_select(dash_duo, selector):
    """The native <select> inside a Carbon select's shadow root, for Selenium's Select."""
    host = dash_duo.find_element(selector)
    return SeleniumSelect(host.shadow_root.find_element(By.CSS_SELECTOR, "select"))


def choose(dash_duo, selector, label):
    """Pick an option by typing its label, as a user can on a focused select.

    (Selenium's select_by_value fires only `change`; a user's pick also
    fires `input`, which is what Carbon listens to.)
    """
    host = dash_duo.find_element(selector)
    host.shadow_root.find_element(By.CSS_SELECTOR, "select").send_keys(label)


def test_select_keeps_its_value_when_the_options_change(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.Select(id="size", options=["S", "M", "L"], value="M"),
            dc.Button("Add XL", id="add"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("size", "value"))
    def show(value):
        return f"value: {value!r}"

    @app.callback(Output("size", "options"), Input("add", "n_clicks"), prevent_initial_call=True)
    def add(_):
        return ["XS", "S", "M", "L", "XL"]

    dash_duo.start_server(app)
    dash_duo.wait_for_element("#size")
    assert shadow_select(dash_duo, "#size").first_selected_option.text.strip() == "M"

    # The user picks L, then the options change: L stays selected
    choose(dash_duo, "#size", "L")
    dash_duo.wait_for_text_to_equal("#out", "value: 'L'")
    dash_duo.find_element("#add").click()
    until(lambda: len(shadow_select(dash_duo, "#size").options) == 5, timeout=4)
    assert shadow_select(dash_duo, "#size").first_selected_option.text.strip() == "L"

    assert dash_duo.get_logs() == []


def test_page_has_a_header_and_sets_the_theme(dash_duo):
    app = Dash(__name__)
    app.layout = dc.Page(
        html.P("Hello", id="content"),
        title="Sales Dashboard",
        logo=html.Img(src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'/>", height=24),
        header_content=dc.Select(id="region", options=["World"], value="World", size="sm"),
        theme="g10",
    )

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal(".carbonite-header-title", "Sales Dashboard")

    script = dash_duo.driver.execute_script
    assert script("return document.documentElement.dataset.carbonTheme") == "g10"
    # The content starts below the fixed 3rem header
    header_bottom = script("return document.querySelector('cds-header').getBoundingClientRect().bottom")
    content_top = script("return document.getElementById('content').getBoundingClientRect().top")
    assert header_bottom == 48
    assert content_top > header_bottom
    assert dash_duo.find_element(".carbonite-header-content #region")

    assert dash_duo.get_logs() == []


def current_nav_links(dash_duo):
    """The labels of the side nav links Carbon shows as the current page."""
    return dash_duo.driver.execute_script(
        """
        return [...document.querySelectorAll('cds-side-nav-link')]
            .filter(link => link.shadowRoot.querySelector('a').classList.contains('cds--side-nav__link--current'))
            .map(link => link.textContent.trim());
        """
    )


def test_page_nav_items_link_dash_pages(dash_duo):
    import dash

    app = Dash(__name__, use_pages=True, pages_folder="")
    dash.register_page("home", path="/", name="Overview", order=0, layout=html.H1("Overview page", id="heading"))
    dash.register_page("reports", path="/reports", name="Reports", order=1, layout=html.H1("Reports page", id="heading"))

    items = dc.page_nav_items()
    assert [(item.children, item.href) for item in items] == [("Overview", "/"), ("Reports", "/reports")]

    app.layout = dc.Page(dash.page_container, title="Pages", sidebar=dc.SideNav(items))

    dash_duo.driver.set_window_size(1280, 800)
    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#heading", "Overview page")
    dash_duo.driver.execute_script("window.notReloaded = true")

    dash_duo.find_element("cds-side-nav-link[href='/reports']").click()
    dash_duo.wait_for_text_to_equal("#heading", "Reports page")
    assert current_nav_links(dash_duo) == ["Reports"]
    assert dash_duo.driver.execute_script("return window.notReloaded") is True

    assert dash_duo.get_logs() == []


def shadow(dash_duo, selector, inner):
    """An element inside a Carbon component's shadow root."""
    return dash_duo.find_element(selector).shadow_root.find_element(By.CSS_SELECTOR, inner)


def test_file_uploader_reports_like_dcc_upload(dash_duo, tmp_path):
    import base64

    small = tmp_path / "small.csv"
    small.write_bytes(b"a,b\n1,2\n")
    big = tmp_path / "big.csv"
    big.write_text("x" * 2048)

    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.FileUploader(id="files", label="Data", multiple=True, accept=[".csv"], max_size=1024),
            dc.Button("Clear", id="clear"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("files", "contents"), Input("files", "filename"))
    def show(contents, filenames):
        if not contents:
            return "none"
        texts = [base64.b64decode(c.split(",", 1)[1]).decode() for c in contents]
        return f"{filenames}: {texts!r}"

    @app.callback(Output("files", "contents"), Input("clear", "n_clicks"), prevent_initial_call=True)
    def clear(_):
        return None

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "none")

    chooser = shadow(dash_duo, "#files cds-file-uploader-button", "input[type=file]")
    chooser.send_keys(f"{small}\n{big}")
    dash_duo.wait_for_text_to_equal("#out", "['small.csv']: ['a,b\\n1,2\\n']")

    states = "return [...document.querySelectorAll('#files cds-file-uploader-item')].map(i => [i.textContent, i.state, i.invalid])"
    until(lambda: dash_duo.driver.execute_script(states) == [["small.csv", "complete", False], ["big.csv", "edit", True]], timeout=4)

    dash_duo.find_element("#clear").click()
    dash_duo.wait_for_text_to_equal("#out", "none")
    until(lambda: dash_duo.driver.execute_script(states) == [], timeout=4)

    assert dash_duo.get_logs() == []


def test_modal_opens_and_reports_closing(dash_duo):
    from dash import ctx

    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.Button("Delete", id="delete"),
            dc.Modal(
                id="confirm",
                title="Delete file?",
                children=html.P("This can't be undone.", id="body"),
                footer=[dc.Button("Cancel", kind="secondary", close_modal=True, id="cancel"), dc.Button("Delete", id="yes", kind="danger")],
            ),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("confirm", "open"), Input("delete", "n_clicks"), Input("yes", "n_clicks"), prevent_initial_call=True)
    def toggle(_, __):
        return ctx.triggered_id == "delete"

    @app.callback(Output("out", "children"), Input("confirm", "open"))
    def show(is_open):
        return f"open: {is_open!r}"

    dash_duo.start_server(app)
    # Not set in the layout: None, as Dash sends unset props
    dash_duo.wait_for_text_to_equal("#out", "open: None")
    assert not dash_duo.find_element("#body").is_displayed()

    dash_duo.find_element("#delete").click()
    dash_duo.wait_for_text_to_equal("#out", "open: True")
    until(lambda: dash_duo.find_element("#body").is_displayed(), timeout=4)

    # Cancel closes it without a callback, and Dash hears of it
    dash_duo.find_element("#cancel").click()
    dash_duo.wait_for_text_to_equal("#out", "open: False")
    until(lambda: not dash_duo.find_element("#body").is_displayed(), timeout=4)

    dash_duo.find_element("#delete").click()
    dash_duo.wait_for_text_to_equal("#out", "open: True")
    until(lambda: dash_duo.find_element("#yes").is_displayed(), timeout=4)
    dash_duo.find_element("#yes").click()
    dash_duo.wait_for_text_to_equal("#out", "open: False")

    assert dash_duo.get_logs() == []


def test_structured_list_cells_hold_links(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.StructuredList(
                id="sources",
                data=[
                    {"indicator": "GDP", "source": html.A("World Bank", href="https://data.worldbank.org", id="wb")},
                    {"indicator": "Capital", "source": html.A("Wikidata", href="https://www.wikidata.org", id="wd")},
                ],
                columns={"indicator": "Indicator", "source": "Source"},
            ),
        ]
    )

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#wb", "World Bank")
    assert dash_duo.find_element("#sources cds-structured-list-cell #wd").get_attribute("href") == "https://www.wikidata.org/"
    assert dash_duo.get_logs() == []


def test_data_table_details_from_a_callback_and_derived_data(dash_duo):
    import time

    from dash import State

    people = [{"name": "Ann", "age": 34}, {"name": "Bob", "age": 9}, {"name": "Cy", "age": 110}]
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.DataTable(
                id="people",
                data=people,
                row_key="name",
                sortable=True,
                # Every row can expand; a callback fills the details in when opened
                row_details={"Ann": "Loading…", "Bob": "Loading…", "Cy": "Loading…"},
                page_size=2,
                page_sizes=[2, 10],
            ),
            dc.Button("Sort by age", id="sort"),
            dc.Button("Reload", id="reload"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("people", "row_details"), Input("people", "expanded_rows"), State("people", "row_details"), prevent_initial_call=True)
    def details(expanded, current):
        current = dict(current)
        for name in expanded or []:
            current[name] = html.Div([html.B(name), " is here"], id=f"details-{name}")
        return current

    @app.callback(Output("people", "sort_by"), Input("sort", "n_clicks"), prevent_initial_call=True)
    def sort(_):
        return [{"column_id": "age", "direction": "asc"}]

    @app.callback(Output("people", "data"), Input("reload", "n_clicks"), prevent_initial_call=True)
    def reload(_):
        time.sleep(1.5)
        return people

    @app.callback(Output("out", "children"), Input("people", "derived_viewport_data"))
    def show(viewport):
        return "shown: " + ", ".join(row["name"] for row in viewport or [])

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "shown: Ann, Bob")

    dash_duo.find_element("#sort").click()
    dash_duo.wait_for_text_to_equal("#out", "shown: Bob, Ann")

    # Components as details, from a callback on the expanded rows
    first_row = dash_duo.find_element("cds-table-body > cds-table-row")
    first_row.shadow_root.find_element(By.CSS_SELECTOR, ".cds--table-expand__button").click()
    dash_duo.wait_for_text_to_equal("#details-Bob", "Bob is here")

    # The skeleton while new data loads
    dash_duo.find_element("#reload").click()
    until(lambda: dash_duo.driver.execute_script("return document.querySelectorAll('cds-table-body .cds--skeleton__text').length > 0"), timeout=4)
    until(lambda: dash_duo.driver.execute_script("return document.querySelectorAll('cds-table-body .cds--skeleton__text').length === 0"), timeout=6)
    dash_duo.wait_for_text_to_equal("#out", "shown: Bob, Ann")

    assert dash_duo.get_logs() == []


def test_data_table_cells_hold_components_formats_and_icon_actions(dash_duo):
    from dash import State
    from dash.dash_table import FormatTemplate

    def rows(flags):
        return [
            {"country": "France", "flag": html.Img(src=flags["fr"], alt="Flag of France", className="flag"), "gdp": 3051.8, "medal": dc.Tag("Gold", type="green")},
            {"country": "Chad", "flag": html.Img(src=flags["td"], alt="Flag of Chad", className="flag"), "gdp": None, "medal": dc.Tag("Bronze")},
            {"country": "Peru", "flag": html.Img(src=flags["pe"], alt="Flag of Peru", className="flag"), "gdp": 267.6, "medal": dc.Tag("Silver")},
        ]

    pixel = "data:image/gif;base64,R0lGODlhAQABAAAAACw="
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.DataTable(
                id="countries",
                data=rows({"fr": pixel, "td": pixel, "pe": pixel}),
                row_key="country",
                size="sm",
                sortable=True,
                search=True,
                columns=[
                    {"id": "country", "name": "Country", "action": True, "action_icon": dc.icon("popup"), "action_label": "Open profile"},
                    {"id": "flag", "name": "Flag", "sortable": False},
                    {"id": "gdp", "name": "GDP ($bn)", "type": "numeric", "format": {**FormatTemplate.money(1).to_plotly_json(), "nully": "—"}},
                    {"id": "medal", "name": "Medal"},
                ],
            ),
            dc.MultiSelect(id="pick", label="Countries", options=["France", "Chad"], placeholder="Choose countries"),
            dc.Select(id="store", label="Store", hide_label=True, options=["New York"], size="sm"),
            html.P(id="clicked"),
            html.P(id="derived"),
        ]
    )

    @app.callback(Output("clicked", "children"), Input("countries", "n_cell_clicks"), State("countries", "cell_clicked"), prevent_initial_call=True)
    def clicked(_, cell):
        return f"{cell['row']} {cell['column']}"

    @app.callback(Output("derived", "children"), Input("countries", "derived_viewport_data"))
    def derived(viewport):
        # Components come back as their JSON
        return ", ".join(f"{row['country']}:{row['flag']['props']['alt']}:{row['medal']['props']['children']}" for row in viewport or [])

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#derived", "France:Flag of France:Gold, Chad:Flag of Chad:Bronze, Peru:Flag of Peru:Silver")

    # Components in cells; numbers formatted; nully for missing values
    assert len(dash_duo.find_elements("cds-table-cell img.flag")) == 3
    cells = dash_duo.driver.execute_script(
        "return [...document.querySelectorAll('cds-table-body > cds-table-row')].map(r => [...r.querySelectorAll('cds-table-cell')].map(c => c.textContent.trim()))"
    )
    assert [row[2:] for row in cells] == [["$3,051.8", "Gold"], ["—", "Bronze"], ["$267.6", "Silver"]]

    # The size reaches the rows: "md" rows would be 48px ("sm" ones are 32px,
    # here a little taller for the tags in them)
    heights = dash_duo.driver.execute_script("return [...document.querySelectorAll('cds-table-body > cds-table-row')].map(r => r.getBoundingClientRect().height)")
    assert all(height < 40 for height in heights), heights

    # Sorting by the raw numbers (missing last)
    header = dash_duo.find_elements("cds-table-header-cell")[2]
    header.shadow_root.find_element(By.CSS_SELECTOR, "button").click()
    dash_duo.wait_for_text_to_equal("#derived", "Peru:Flag of Peru:Silver, France:Flag of France:Gold, Chad:Flag of Chad:Bronze")

    # An icon button beside the value
    button = dash_duo.find_element("cds-table-body > cds-table-row button.carbonite-cell-action--icon")
    assert button.get_attribute("aria-label") == "Open profile: Peru"
    assert button.find_element(By.CSS_SELECTOR, "svg") is not None
    button.click()
    dash_duo.wait_for_text_to_equal("#clicked", "Peru country")

    # The select's hidden label still labels it
    label = dash_duo.find_element("#store").shadow_root.find_element(By.CSS_SELECTOR, "label")
    assert "cds--visually-hidden" in label.get_attribute("class")

    # The multi-select's placeholder shows only while nothing is chosen
    def trigger_text():
        return dash_duo.driver.execute_script("return document.querySelector('#pick').shadow_root.querySelector('#trigger-label').textContent.trim()".replace("shadow_root", "shadowRoot"))

    assert trigger_text() == "Choose countries"
    dash_duo.driver.execute_script(
        "const el = document.querySelector('#pick'); el.querySelector('cds-multi-select-item').click();"
    )
    until(lambda: trigger_text() == "", timeout=4)

    assert dash_duo.get_logs() == []


def test_values_follow_dash_conventions(dash_duo):
    # What the shared browser tests (e2e/) can't see: their app reports
    # values in one form for every package. Here, Dash's own: props not set
    # in the layout are None until the user acts; n_clicks counts from None;
    # numbers stay numbers; and `open` props report the user opening and
    # closing things
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.Button("Go", id="go"),
            dc.TextInput(id="text", label="Text"),
            dc.NumberInput(id="number", label="Number"),
            dc.Toggle(id="toggle", label="Toggle"),
            dc.Select(id="year", label="Year", options=[2024, 2025]),
            dc.MultiSelect(id="sizes", label="Sizes", options=["S", "M"]),
            dc.InlineNotification(id="banner", title="Heads up"),
            dc.Popover(id="help", trigger=dc.Button("Help", id="trigger", kind="ghost"), children="Some help"),
            html.P(id="out"),
        ]
    )

    ids = ["go", "text", "number", "toggle", "year", "sizes", "banner", "help"]
    props = ["n_clicks", "value", "value", "value", "value", "value", "open", "open"]

    @app.callback(Output("out", "children"), [Input(id, prop) for id, prop in zip(ids, props)])
    def show(*values):
        return " ".join(f"{id}={value!r}" for id, value in zip(ids, values))

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal(
        "#out", "go=None text=None number=None toggle=None year=None sizes=None banner=None help=None"
    )

    dash_duo.find_element("#go").click()
    shadow_input(dash_duo, "#text").send_keys("Ada")
    shadow(dash_duo, "#toggle", ".cds--toggle__switch").click()
    choose(dash_duo, "#year", "2025")
    shadow(dash_duo, "#banner", ".cds--inline-notification__close-button").click()
    dash_duo.find_element("#trigger").click()
    dash_duo.wait_for_text_to_equal(
        "#out", "go=1 text='Ada' number=None toggle=True year=2025 sizes=None banner=False help=True"
    )

    assert dash_duo.get_logs() == []
