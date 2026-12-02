// The framework-neutral part of carbonite: the Carbon web components, their
// styles (carbonite.scss), and fixes for Carbon bugs. The Shiny bundle
// (carbonite.js) and the Dash bundle (py-dash/src/index.js) both import it.
// Anything that talks to Shiny or relies on markup from the R package belongs
// in carbonite.js instead.
import "@carbon/web-components/es/components/ui-shell/index.js";
import "@carbon/web-components/es/components/accordion/index.js";
// No Carbon grid components: carbon_grid() and carbon_column() use the CSS
// grid classes from carbonite.scss.
import "@carbon/web-components/es/components/button/index.js";
import "@carbon/web-components/es/components/select/index.js";
import "@carbon/web-components/es/components/text-input/index.js";
import "@carbon/web-components/es/components/checkbox/index.js";
import "@carbon/web-components/es/components/radio-button/index.js";
import "@carbon/web-components/es/components/slider/index.js";
import "@carbon/web-components/es/components/number-input/index.js";
import "@carbon/web-components/es/components/dropdown/index.js";
import "@carbon/web-components/es/components/multi-select/index.js";
import "@carbon/web-components/es/components/combo-box/index.js";
import "@carbon/web-components/es/components/textarea/index.js";
import "@carbon/web-components/es/components/file-uploader/index.js";
import "@carbon/web-components/es/components/menu/index.js";
import "@carbon/web-components/es/components/menu-button/index.js";
import "@carbon/web-components/es/components/modal/index.js";
import "@carbon/web-components/es/components/overflow-menu/index.js";
import "@carbon/web-components/es/components/content-switcher/index.js";
import "@carbon/web-components/es/components/data-table/index.js";
import "@carbon/web-components/es/components/date-picker/index.js";
// Only the notifications carbonite uses: the barrel (notification/index.js)
// also brings actionable and callout notifications, ~130 KB of styles.
import "@carbon/web-components/es/components/notification/inline-notification.js";
import "@carbon/web-components/es/components/notification/toast-notification.js";
import "@carbon/web-components/es/components/pagination/index.js";
import "@carbon/web-components/es/components/structured-list/index.js";
import "@carbon/web-components/es/components/password-input/index.js";
import "@carbon/web-components/es/components/popover/index.js";
import "@carbon/web-components/es/components/progress-bar/index.js";
import "@carbon/web-components/es/components/progress-indicator/index.js";
import "@carbon/web-components/es/components/tabs/index.js";
import "@carbon/web-components/es/components/tag/index.js";
import "@carbon/web-components/es/components/tile/index.js";
import "@carbon/web-components/es/components/time-picker/index.js";
import "@carbon/web-components/es/components/toggle/index.js";
import "./carbonite.scss";
// Carbon bug fixes
import "./date-picker.js";
import "./slider.js";
import "./number-input.js";
import "./accordion-disabled.js";
// Matches file types and extensions in `accept` as a native file input does
import "./file-uploader-accept.js";
// Opens a popover (cds-popover.carbonite-popover) when its trigger is clicked
import "./popover.js";
// Expandable table rows: no expand button on rows without details
import "./table-expand.js";
// Re-measures expandable tiles whose content changes size
import "./expandable-tile.js";
// A multi-select's placeholder only while nothing is chosen
import "./multi-select.js";
// A select's hover text is the chosen option's label, not its index
import "./select-title.js";
