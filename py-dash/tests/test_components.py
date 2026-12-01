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


def test_button_counts_clicks(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div([dc.Button("Go", id="go", kind="secondary"), html.P(id="out")])

    @app.callback(Output("out", "children"), Input("go", "n_clicks"))
    def show(n_clicks):
        return f"clicks: {n_clicks}"

    dash_duo.start_server(app)
    # Like html.Button: None until the first click (Dash sends only props set in the layout)
    dash_duo.wait_for_text_to_equal("#out", "clicks: None")

    # Carbon has upgraded the element and rendered the kind
    assert dash_duo.driver.execute_script("return document.getElementById('go').kind") == "secondary"

    dash_duo.find_element("#go").click()
    dash_duo.wait_for_text_to_equal("#out", "clicks: 1")
    dash_duo.find_element("#go").click()
    dash_duo.wait_for_text_to_equal("#out", "clicks: 2")

    # No browser errors, including 404s for the bundle or its fonts
    assert dash_duo.get_logs() == []


def test_text_input_reports_typing_and_takes_callback_values(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.TextInput(id="name", label="Name"),
            dc.Button("Clear", id="clear"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("name", "value"))
    def show(value):
        return f"value: {value!r}"

    @app.callback(Output("name", "value"), Input("clear", "n_clicks"), prevent_initial_call=True)
    def clear(_):
        return ""

    dash_duo.start_server(app)
    # Like dcc.Input: None until typed in or set
    dash_duo.wait_for_text_to_equal("#out", "value: None")

    shadow_input(dash_duo, "#name").send_keys("Ada")
    dash_duo.wait_for_text_to_equal("#out", "value: 'Ada'")

    dash_duo.find_element("#clear").click()
    dash_duo.wait_for_text_to_equal("#out", "value: ''")
    assert shadow_input(dash_duo, "#name").get_attribute("value") == ""

    assert dash_duo.get_logs() == []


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


def test_select_reports_choices_and_takes_callback_options(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.Select(id="year", label="Year", options=[2024, 2025]),
            dc.Button("More years", id="more"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("year", "value"))
    def show(value):
        return f"value: {value!r}"

    @app.callback(
        Output("year", "options"), Output("year", "value"), Input("more", "n_clicks"), prevent_initial_call=True
    )
    def more_years(_):
        return [2023, 2024, 2025, 2026], 2026

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "value: None")
    # Nothing selected yet: Carbon shows the placeholder
    assert shadow_select(dash_duo, "#year").first_selected_option.text.strip() == "Choose an option"

    # A numeric value comes back as a number
    choose(dash_duo, "#year", "2025")
    dash_duo.wait_for_text_to_equal("#out", "value: 2025")

    # New options and value from a callback: the native select follows
    dash_duo.find_element("#more").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 2026")
    select = shadow_select(dash_duo, "#year")
    # The options show their labels (their values are indices: see
    # srcjs/controllers/options.js)
    assert [option.text.strip() for option in select.options] == ["2023", "2024", "2025", "2026"]
    assert select.first_selected_option.text.strip() == "2026"

    assert dash_duo.get_logs() == []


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


def test_side_nav_navigates_without_reloading(dash_duo):
    from dash import dcc

    app = Dash(__name__)
    app.layout = dc.Page(
        [dcc.Location(id="url"), html.H1(id="heading")],
        title="Shop",
        sidebar=dc.SideNav(
            [
                dc.NavItem("Home", href="/"),
                dc.NavItem("Sales", href="/sales"),
                dc.NavItem("Costs", href="/costs"),
            ]
        ),
    )

    @app.callback(Output("heading", "children"), Input("url", "pathname"))
    def show(pathname):
        return {"/sales": "Sales", "/costs": "Costs"}.get(pathname, "Home")

    # Wider than Carbon's lg breakpoint (1056px), where the nav is always shown
    dash_duo.driver.set_window_size(1280, 800)
    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#heading", "Home")
    assert current_nav_links(dash_duo) == ["Home"]

    # Survives only if the page isn't reloaded
    dash_duo.driver.execute_script("window.notReloaded = true")

    dash_duo.find_element("cds-side-nav-link[href='/sales']").click()
    dash_duo.wait_for_text_to_equal("#heading", "Sales")
    assert dash_duo.driver.current_url.endswith("/sales")
    assert current_nav_links(dash_duo) == ["Sales"]

    dash_duo.find_element("cds-side-nav-link[href='/costs']").click()
    dash_duo.wait_for_text_to_equal("#heading", "Costs")

    # Back
    dash_duo.driver.back()
    dash_duo.wait_for_text_to_equal("#heading", "Sales")
    until(lambda: current_nav_links(dash_duo) == ["Sales"], timeout=4)

    assert dash_duo.driver.execute_script("return window.notReloaded") is True
    # On a wide window the nav is shown beside the content, with no menu button
    assert dash_duo.find_element("cds-side-nav-link[href='/']").is_displayed()
    assert not dash_duo.find_element("cds-header-menu-button").is_displayed()

    assert dash_duo.get_logs() == []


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


def test_side_nav_opens_from_the_menu_button_on_small_screens(dash_duo):
    from dash import dcc

    app = Dash(__name__)
    app.layout = dc.Page(
        [dcc.Location(id="url"), html.H1(id="heading")],
        sidebar=dc.SideNav([dc.NavItem("Home", href="/"), dc.NavItem("Sales", href="/sales")]),
    )

    @app.callback(Output("heading", "children"), Input("url", "pathname"))
    def show(pathname):
        return "Sales" if pathname == "/sales" else "Home"

    dash_duo.driver.set_window_size(400, 800)
    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#heading", "Home")

    expanded = lambda: dash_duo.driver.execute_script("return document.querySelector('cds-side-nav').expanded")
    assert expanded() is False

    dash_duo.find_element("cds-header-menu-button").click()
    until(lambda: expanded() is True, timeout=4)

    # Choosing a page navigates and closes the nav
    dash_duo.find_element("cds-side-nav-link[href='/sales']").click()
    dash_duo.wait_for_text_to_equal("#heading", "Sales")
    until(lambda: expanded() is False, timeout=4)

    assert dash_duo.get_logs() == []


def test_rail_side_nav_shows_icons_and_expands_on_hover(dash_duo):
    from dash import dcc
    from selenium.webdriver.common.action_chains import ActionChains

    app = Dash(__name__)
    app.layout = dc.Page(
        [dcc.Location(id="url"), html.H1("Content", id="heading")],
        sidebar=dc.SideNav(
            [
                dc.NavItem("Home", href="/", icon=dc.icon("home")),
                dc.NavItem("Reports", href="/reports", icon=dc.icon("report")),
            ],
            rail=True,
        ),
    )

    dash_duo.driver.set_window_size(1280, 800)
    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#heading", "Content")

    script = dash_duo.driver.execute_script
    nav_width = lambda: script(
        "return document.querySelector('cds-side-nav').shadowRoot.querySelector('.cds--side-nav').getBoundingClientRect().width"
    )
    content_left = lambda: script("return document.getElementById('heading').getBoundingClientRect().left")

    # A 3rem strip of icons, with the content after it
    until(lambda: nav_width() == 48, timeout=4)
    assert content_left() == 48 + 16
    icon_box = script(
        "const r = document.querySelector('cds-side-nav-link svg').getBoundingClientRect(); return [r.width, r.height];"
    )
    assert icon_box == [16, 16]

    # Hovering expands it over the content, which stays put
    ActionChains(dash_duo.driver).move_to_element(dash_duo.find_element("cds-side-nav-link[href='/reports']")).perform()
    until(lambda: nav_width() == 256, timeout=4)
    assert content_left() == 48 + 16

    # A rail stays a strip on small screens too
    dash_duo.driver.set_window_size(400, 800)
    ActionChains(dash_duo.driver).move_by_offset(300, 300).perform()
    until(lambda: content_left() == 48 + 16, timeout=4)

    assert dash_duo.get_logs() == []


def open_list(dash_duo, selector):
    """Open a Carbon list box by clicking its field, as a user does."""
    dash_duo.find_element(selector).shadow_root.find_element(By.CSS_SELECTOR, "#trigger-button").click()


def shown_label(dash_duo, selector):
    """The text Carbon shows in a dropdown's button (the chosen item, or the placeholder)."""
    return dash_duo.driver.execute_script(
        "return document.querySelector(arguments[0]).shadowRoot.querySelector('.cds--list-box__label').textContent.trim()",
        selector,
    )


def test_dropdown_reports_choices_and_follows_callbacks(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.Dropdown(id="year", label="Year", options=[2024, 2025]),
            dc.Button("Set 2025", id="set"),
            dc.Button("Relabel", id="relabel"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("year", "value"))
    def show(value):
        return f"value: {value!r}"

    @app.callback(Output("year", "value"), Input("set", "n_clicks"), prevent_initial_call=True)
    def set_year(_):
        return 2025

    # New options, same value: Carbon must show the new label
    @app.callback(Output("year", "options"), Input("relabel", "n_clicks"), prevent_initial_call=True)
    def relabel(_):
        return [{"label": "Last year", "value": 2024}, {"label": "This year", "value": 2025}]

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "value: None")
    assert shown_label(dash_duo, "#year") == "Choose an option"

    open_list(dash_duo, "#year")
    dash_duo.find_element("cds-dropdown-item:nth-of-type(1)").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 2024")
    assert shown_label(dash_duo, "#year") == "2024"

    dash_duo.find_element("#set").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 2025")
    until(lambda: shown_label(dash_duo, "#year") == "2025", timeout=4)

    dash_duo.find_element("#relabel").click()
    until(lambda: shown_label(dash_duo, "#year") == "This year", timeout=4)
    assert dash_duo.find_element("#out").text == "value: 2025"

    assert dash_duo.get_logs() == []


def test_combo_box_filters_and_clears(dash_duo):
    from selenium.webdriver.common.keys import Keys

    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.ComboBox(id="city", label="City", options={"nyc": "New York", "par": "Paris", "rom": "Rome"}),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("city", "value"))
    def show(value):
        return f"value: {value!r}"

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "value: None")
    field = lambda: dash_duo.find_element("#city").shadow_root.find_element(By.CSS_SELECTOR, "input")
    visible_items = lambda: dash_duo.driver.execute_script(
        "return [...document.querySelectorAll('cds-combo-box-item')].filter(i => i.style.display !== 'none').map(i => i.textContent.trim())"
    )

    # Typing filters the options. (Enter also chooses the highlighted one for
    # a user, but not with Selenium's Enter key, so click the option.)
    field().send_keys("Pa")
    until(lambda: visible_items() == ["Paris"], timeout=4)
    dash_duo.find_element("cds-combo-box-item:nth-of-type(2)").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 'par'")

    # The × button clears it
    dash_duo.find_element("#city").shadow_root.find_element(By.CSS_SELECTOR, "#selection-button").click()
    dash_duo.wait_for_text_to_equal("#out", "value: None")

    # Choose again, then delete the text and leave: Carbon clears the value
    # without its select event
    field().send_keys("Ro")
    until(lambda: visible_items() == ["Rome"], timeout=4)
    dash_duo.find_element("cds-combo-box-item:nth-of-type(3)").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 'rom'")
    field().send_keys(Keys.BACKSPACE * len("Rome"))
    until(lambda: field().get_attribute("value") == "", timeout=4)
    field().send_keys(Keys.TAB)
    dash_duo.wait_for_text_to_equal("#out", "value: None")

    assert dash_duo.get_logs() == []


def test_multi_select_reports_a_list(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.MultiSelect(id="sizes", label="Sizes", options=["S", "M", "L", "XL"], value=["M"]),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("sizes", "value"))
    def show(value):
        return f"value: {value!r}"

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "value: ['M']")
    badge = lambda: dash_duo.driver.execute_script(
        "const tag = document.getElementById('sizes').shadowRoot.querySelector('.cds--tag'); return tag ? tag.textContent.trim() : null"
    )
    # The initial value shows as Carbon's count badge
    until(lambda: badge() == "1", timeout=4)

    open_list(dash_duo, "#sizes")
    dash_duo.find_element("cds-multi-select-item:nth-of-type(4)").click()
    dash_duo.wait_for_text_to_equal("#out", "value: ['M', 'XL']")
    dash_duo.find_element("cds-multi-select-item:nth-of-type(1)").click()
    # In the options' order, not the order chosen
    dash_duo.wait_for_text_to_equal("#out", "value: ['S', 'M', 'XL']")
    until(lambda: badge() == "3", timeout=4)

    # The badge's × clears them all
    dash_duo.find_element("#sizes").shadow_root.find_element(By.CSS_SELECTOR, "#selection-button").click()
    dash_duo.wait_for_text_to_equal("#out", "value: []")

    assert dash_duo.get_logs() == []


def shadow(dash_duo, selector, inner):
    """An element inside a Carbon component's shadow root."""
    return dash_duo.find_element(selector).shadow_root.find_element(By.CSS_SELECTOR, inner)


def test_checkbox_and_radio_groups(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.CheckboxGroup(id="toppings", label="Toppings", options=["Cheese", "Ham", "Olives"], value=["Ham"]),
            dc.RadioGroup(id="crust", label="Crust", options={"thin": "Thin", "deep": "Deep pan"}, orientation="horizontal"),
            dc.Button("Reset", id="reset"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("toppings", "value"), Input("crust", "value"))
    def show(toppings, crust):
        return f"{toppings!r} {crust!r}"

    @app.callback(
        Output("toppings", "value"), Output("crust", "value"), Input("reset", "n_clicks"), prevent_initial_call=True
    )
    def reset(_):
        return ["Olives"], "thin"

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "['Ham'] None")
    checked = lambda: dash_duo.driver.execute_script(
        "return [...document.querySelectorAll('#toppings cds-checkbox')].map(c => c.checked)"
    )
    radio = lambda: dash_duo.driver.execute_script(
        "return [...document.querySelectorAll('#crust cds-radio-button')].map(r => r.checked)"
    )
    assert checked() == [False, True, False]

    dash_duo.find_element("#toppings cds-checkbox:nth-of-type(3)").click()
    dash_duo.wait_for_text_to_equal("#out", "['Ham', 'Olives'] None")
    dash_duo.find_element("#toppings cds-checkbox:nth-of-type(1)").click()
    # In the options' order
    dash_duo.wait_for_text_to_equal("#out", "['Cheese', 'Ham', 'Olives'] None")

    dash_duo.find_element("#crust cds-radio-button:nth-of-type(2)").click()
    dash_duo.wait_for_text_to_equal("#out", "['Cheese', 'Ham', 'Olives'] 'deep'")

    # Values from a callback check the right boxes and button
    dash_duo.find_element("#reset").click()
    dash_duo.wait_for_text_to_equal("#out", "['Olives'] 'thin'")
    until(lambda: checked() == [False, False, True] and radio() == [True, False], timeout=4)

    assert dash_duo.get_logs() == []


def test_toggle(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div([dc.Toggle(id="alerts", label="Alerts", on_label="Yes", off_label="No"), html.P(id="out")])

    @app.callback(Output("out", "children"), Input("alerts", "value"))
    def show(value):
        return f"value: {value!r}"

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "value: None")
    state_text = lambda: dash_duo.driver.execute_script(
        "return document.getElementById('alerts').shadowRoot.querySelector('.cds--toggle__text').textContent.trim()"
    )
    assert state_text() == "No"

    shadow(dash_duo, "#alerts", ".cds--toggle__switch").click()
    dash_duo.wait_for_text_to_equal("#out", "value: True")
    until(lambda: state_text() == "Yes", timeout=4)
    shadow(dash_duo, "#alerts", ".cds--toggle__switch").click()
    dash_duo.wait_for_text_to_equal("#out", "value: False")

    assert dash_duo.get_logs() == []


def test_number_input_reports_typing_and_steps(dash_duo):
    from selenium.webdriver.common.keys import Keys

    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.NumberInput(id="qty", label="Quantity", min=0, max=10, step=2),
            dc.Button("Set 7", id="set"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("qty", "value"))
    def show(value):
        return f"value: {value!r}"

    @app.callback(Output("qty", "value"), Input("set", "n_clicks"), prevent_initial_call=True)
    def set_seven(_):
        return 7

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "value: None")
    field = lambda: shadow(dash_duo, "#qty", "input")

    # Typing: each keystroke's number, not the one before it
    field().send_keys("4")
    dash_duo.wait_for_text_to_equal("#out", "value: 4")
    field().send_keys(".5")
    dash_duo.wait_for_text_to_equal("#out", "value: 4.5")

    # Emptying it is None
    field().send_keys(Keys.BACKSPACE * 3)
    dash_duo.wait_for_text_to_equal("#out", "value: None")

    # Step buttons, within max
    dash_duo.find_element("#set").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 7")
    until(lambda: field().get_attribute("value") == "7", timeout=4)
    shadow(dash_duo, "#qty", ".up-icon").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 9")
    shadow(dash_duo, "#qty", ".up-icon").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 10")
    shadow(dash_duo, "#qty", ".down-icon").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 8")

    assert dash_duo.get_logs() == []


def test_text_area_and_password_input(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.TextArea(id="notes", label="Notes", max_count=20),
            dc.PasswordInput(id="pw", label="Password"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("notes", "value"), Input("pw", "value"))
    def show(notes, pw):
        return f"{notes!r} {pw!r}"

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "None None")

    shadow(dash_duo, "#notes", "textarea").send_keys("Two\nlines")
    # repr() writes the newline as \n
    dash_duo.wait_for_text_to_equal("#out", "'Two\\nlines' None")
    counter = dash_duo.driver.execute_script(
        "return document.getElementById('notes').shadowRoot.querySelector('.cds--label--right, .cds--text-area__label-wrapper').textContent"
    )
    assert "9/20" in counter

    field = shadow(dash_duo, "#pw", "input")
    field.send_keys("s3cret")
    dash_duo.wait_for_text_to_equal("#out", "'Two\\nlines' 's3cret'")
    assert field.get_attribute("type") == "password"
    shadow(dash_duo, "#pw", ".cds--text-input--password__visibility__toggle").click()
    until(lambda: shadow(dash_duo, "#pw", "input").get_attribute("type") == "text", timeout=4)

    assert dash_duo.get_logs() == []


def test_slider_reports_keys_and_callbacks(dash_duo):
    from selenium.webdriver.common.keys import Keys

    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.Slider(id="bins", label="Bins", min=0, max=10, value=5),
            dc.Slider(id="price", label="Price", min=0, max=1000, step=10, value=[200, 800]),
            dc.Button("Set", id="set"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("bins", "value"), Input("price", "value"))
    def show(bins, price):
        return f"bins: {bins!r}, price: {price!r}"

    @app.callback(Output("bins", "value"), Output("price", "value"), Input("set", "n_clicks"), prevent_initial_call=True)
    def set_values(_):
        return 9, [100, 300]

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "bins: 5, price: [200, 800]")

    shadow(dash_duo, "#bins", "#thumb").send_keys(Keys.ARROW_RIGHT)
    dash_duo.wait_for_text_to_equal("#out", "bins: 6, price: [200, 800]")
    shadow(dash_duo, "#price", "#thumb-upper").send_keys(Keys.ARROW_LEFT)
    dash_duo.wait_for_text_to_equal("#out", "bins: 6, price: [200, 790]")

    dash_duo.find_element("#set").click()
    dash_duo.wait_for_text_to_equal("#out", "bins: 9, price: [100, 300]")
    script = "const el = document.getElementById(arguments[0]); return [el.value, el.unstable_valueUpper ?? null]"
    until(lambda: dash_duo.driver.execute_script(script, "price") == [100, 300], timeout=4)
    assert dash_duo.driver.execute_script(script, "bins") == [9, None]

    assert dash_duo.get_logs() == []


def test_time_picker_reports_24_hour_times(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.TimePicker(id="start", label="Start"),
            dc.TimePicker(id="end", label="End", clock="24", value="18:45"),
            dc.Button("Set", id="set"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("start", "value"), Input("end", "value"))
    def show(start, end):
        return f"start: {start!r}, end: {end!r}"

    @app.callback(Output("start", "value"), Input("set", "n_clicks"), prevent_initial_call=True)
    def set_start(_):
        return "00:10"

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "start: None, end: '18:45'")

    shadow(dash_duo, "#start", "input").send_keys("2:30")
    dash_duo.wait_for_text_to_equal("#out", "start: '02:30', end: '18:45'")
    period = dash_duo.find_element("#start cds-time-picker-select").shadow_root.find_element(By.CSS_SELECTOR, "select")
    # Typed: Selenium's Select fires only `change`, not Carbon's event
    period.send_keys("PM")
    dash_duo.wait_for_text_to_equal("#out", "start: '14:30', end: '18:45'")

    dash_duo.find_element("#set").click()
    dash_duo.wait_for_text_to_equal("#out", "start: '00:10', end: '18:45'")
    shown = "const el = document.getElementById('start'); return [el.value, el.querySelector('cds-time-picker-select').value]"
    until(lambda: dash_duo.driver.execute_script(shown) == ["12:10", "AM"], timeout=4)

    assert dash_duo.get_logs() == []


def test_content_switcher_switches_panels(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.ContentSwitcher(
                id="view",
                options=[
                    {"label": "Chart", "value": "chart"},
                    {"label": "Table", "value": "table"},
                    {"label": "Map", "value": "map", "disabled": True},
                ],
                children=[html.P("Chart panel", id="chart"), html.P("Table panel", id="table"), html.P("Map panel")],
            ),
            dc.Button("Back to chart", id="back"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("view", "value"))
    def show(value):
        return f"value: {value!r}"

    @app.callback(Output("view", "value"), Input("back", "n_clicks"), prevent_initial_call=True)
    def back(_):
        return "chart"

    dash_duo.start_server(app)
    # The first enabled option, told to Dash
    dash_duo.wait_for_text_to_equal("#out", "value: 'chart'")
    dash_duo.wait_for_element("#chart")
    assert dash_duo.find_element("#chart").is_displayed()
    assert not dash_duo.find_element("#table").is_displayed()

    dash_duo.find_element("#view cds-content-switcher-item[value='table']").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 'table'")
    until(lambda: dash_duo.find_element("#table").is_displayed(), timeout=4)
    assert not dash_duo.find_element("#chart").is_displayed()

    dash_duo.find_element("#back").click()
    dash_duo.wait_for_text_to_equal("#out", "value: 'chart'")
    until(lambda: dash_duo.find_element("#chart").is_displayed(), timeout=4)
    assert not dash_duo.find_element("#table").is_displayed()

    assert dash_duo.get_logs() == []


def test_button_icon(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div([dc.Button("Add", id="add", icon=dc.icon("add"))])

    dash_duo.start_server(app)
    dash_duo.wait_for_element("#add svg[slot='icon']")
    # Carbon shows it in its icon slot
    assigned = "return document.getElementById('add').shadowRoot.querySelector('slot[name=icon]').assignedElements().length"
    until(lambda: dash_duo.driver.execute_script(assigned) == 1, timeout=4)

    assert dash_duo.get_logs() == []


def test_date_pickers_report_dates_and_follow_callbacks(dash_duo):
    from selenium.webdriver.common.keys import Keys

    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.DatePicker(id="due", label="Due", min_date_allowed="2026-01-01"),
            dc.DateRangePicker(id="period", start_date="2026-01-05", end_date="2026-01-09"),
            dc.Button("Set", id="set"),
            html.P(id="out"),
        ]
    )

    @app.callback(
        Output("out", "children"), Input("due", "date"), Input("period", "start_date"), Input("period", "end_date")
    )
    def show(due, start, end):
        return f"due: {due!r}, period: {start!r} to {end!r}"

    @app.callback(
        Output("due", "date"),
        Output("period", "start_date"),
        Output("period", "end_date"),
        Input("set", "n_clicks"),
        prevent_initial_call=True,
    )
    def set_dates(_):
        return "2026-06-15", "2026-07-01", "2026-07-10"

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "due: None, period: '2026-01-05' to '2026-01-09'")
    # Carbon shows the range in its two boxes
    boxes = "return [...document.querySelectorAll('#period cds-date-picker-input')].map(i => i.shadowRoot.querySelector('input').value)"
    until(lambda: dash_duo.driver.execute_script(boxes) == ["01/05/2026", "01/09/2026"], timeout=4)

    field = shadow(dash_duo, "#due cds-date-picker-input", "input")
    field.send_keys("03/04/2026", Keys.ENTER)
    dash_duo.wait_for_text_to_equal("#out", "due: '2026-03-04', period: '2026-01-05' to '2026-01-09'")
    # Carbon leaves the calendar open over the page
    field.send_keys(Keys.ESCAPE)
    until(lambda: not dash_duo.driver.execute_script("return document.getElementById('due').open"), timeout=4)

    dash_duo.find_element("#set").click()
    dash_duo.wait_for_text_to_equal("#out", "due: '2026-06-15', period: '2026-07-01' to '2026-07-10'")
    until(lambda: dash_duo.driver.execute_script(boxes) == ["07/01/2026", "07/10/2026"], timeout=4)
    assert dash_duo.driver.execute_script("return document.getElementById('due').value") == "2026-06-15"

    assert dash_duo.get_logs() == []


def test_menus_report_each_choice(dash_duo):
    from dash import State

    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.MenuButton(id="actions", label="Actions", items=["Edit", {"label": "Copy", "value": 2}]),
            dc.OverflowMenu(id="more", items=[{"label": "Delete", "value": "delete", "danger": True}]),
            html.P(id="out"),
        ]
    )

    @app.callback(
        Output("out", "children"),
        Input("actions", "n_clicks"),
        Input("more", "n_clicks"),
        State("actions", "value"),
        State("more", "value"),
    )
    def show(n_actions, n_more, action, more):
        return f"actions: {action!r} x{n_actions}, more: {more!r} x{n_more}"

    def choose(menu, label):
        dash_duo.find_element(f"#{menu}").click()
        item = dash_duo.find_element(f"#{menu} cds-menu-item[label='{label}']")
        until(item.is_displayed, timeout=4)
        item.click()

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "actions: None xNone, more: None xNone")

    choose("actions", "Copy")
    dash_duo.wait_for_text_to_equal("#out", "actions: 2 x1, more: None xNone")
    choose("actions", "Copy")
    dash_duo.wait_for_text_to_equal("#out", "actions: 2 x2, more: None xNone")
    choose("more", "Delete")
    dash_duo.wait_for_text_to_equal("#out", "actions: 2 x2, more: 'delete' x1")

    assert dash_duo.get_logs() == []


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


def test_notifications_and_inline_notification(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.Button("Save", id="save"),
            dc.InlineNotification(id="banner", title="Heads up", subtitle="Maintenance tonight"),
            dc.Notifications(id="toasts"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("toasts", "toast"), Input("save", "n_clicks"), prevent_initial_call=True)
    def saved(n):
        return dc.toast(f"Saved {n}", kind="success", duration=None)

    @app.callback(Output("out", "children"), Input("banner", "open"))
    def show(is_open):
        return f"banner: {is_open!r}"

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "banner: None")
    shadow(dash_duo, "#banner", ".cds--inline-notification__close-button").click()
    dash_duo.wait_for_text_to_equal("#out", "banner: False")

    dash_duo.find_element("#save").click()
    dash_duo.find_element("#save").click()
    titles = "return [...document.querySelectorAll('#toasts cds-toast-notification')].map(t => t.textContent.trim())"
    until(lambda: dash_duo.driver.execute_script(titles) == ["Saved 1", "Saved 2"], timeout=4)

    first = dash_duo.find_element("#toasts cds-toast-notification")
    first.shadow_root.find_element(By.CSS_SELECTOR, ".cds--toast-notification__close-button").click()
    until(lambda: dash_duo.driver.execute_script(titles) == ["Saved 2"], timeout=4)


    assert dash_duo.get_logs() == []


def test_progress_indicator_and_popover(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.ProgressIndicator(id="steps", steps=["Account", "Details", "Review"], clickable=True),
            dc.ProgressBar(id="bar", label="Loading", value=None),
            dc.Popover(id="help", trigger=dc.Button("Help", id="trigger", kind="ghost"), children="Some help"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("steps", "current"), Input("help", "open"))
    def show(current, is_open):
        return f"step: {current!r}, help: {is_open!r}"

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "step: None, help: None")
    # Indeterminate: no value
    assert dash_duo.driver.execute_script("return document.getElementById('bar').hasAttribute('value')") is False

    dash_duo.find_element("#steps cds-progress-step[label='Review']").click()
    dash_duo.wait_for_text_to_equal("#out", "step: 2, help: None")

    dash_duo.find_element("#trigger").click()
    dash_duo.wait_for_text_to_equal("#out", "step: 2, help: True")

    assert dash_duo.get_logs() == []


def test_structured_list_selects_rows(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.StructuredList(
                id="people",
                data=[{"name": "Ann", "id": 1}, {"name": "Bob", "id": 2}],
                columns=[{"id": "name", "name": "Name"}],
                selection="single",
                row_key="id",
            ),
            dc.Button("Pick Ann", id="ann"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("people", "selected"))
    def show(selected):
        return f"selected: {selected!r}"

    @app.callback(Output("people", "selected"), Input("ann", "n_clicks"), prevent_initial_call=True)
    def pick(_):
        return 1

    dash_duo.start_server(app)
    dash_duo.wait_for_text_to_equal("#out", "selected: None")
    headings = "return [...document.querySelectorAll('#people cds-structured-list-header-cell')].map(c => c.textContent)"
    assert dash_duo.driver.execute_script(headings) == ["Name"]

    dash_duo.find_element("#people cds-structured-list-row:nth-child(2)").click()
    dash_duo.wait_for_text_to_equal("#out", "selected: 2")

    dash_duo.find_element("#ann").click()
    dash_duo.wait_for_text_to_equal("#out", "selected: 1")
    chosen = "return [...document.querySelectorAll('#people cds-structured-list-row')].map(r => r.selected)"
    until(lambda: dash_duo.driver.execute_script(chosen) == [True, False], timeout=4)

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
