# UIFrame

139 React 19 components and blocks for product screens. You get the source: TypeScript, CSS Modules and design tokens, with
light and dark themes. No Tailwind needed.

See each one working at [uiframe.dev/components](https://uiframe.dev/components/).

## Install

You need a React 19 project with CSS Modules, such as Next.js or Vite. Run this in its root:

```bash
npx -y https://uiframe.dev/uiframe.tgz add button dialog
```

Or use the shadcn command:

```bash
npx shadcn@latest add https://uiframe.dev/r/button.json
```

Then import the tokens once, at the root of the app, and use the component:

```tsx
import "@/components/uiframe/tokens.css";
import { Button } from "@/components/uiframe/Button";
```

If your project has no `@` alias, use a relative path.

### By hand

1. Copy the component from [`components/uiframe`](components/uiframe), with its `.module.css` file, every file it imports, and `tokens.css`.
2. Install the packages it imports: `npm install @hugeicons/core-free-icons @hugeicons/react motion`. Its page in [`docs`](docs) says which ones it needs.

## Themes

Dark mode is `data-theme="dark"` on `<html>`. To change the look, set the `--uf-*` variables in your own stylesheet, after
`tokens.css`.

## What is here

| Folder | Content |
| --- | --- |
| `components/uiframe` | The components, the files they share, and `tokens.css` |
| `components/uiframe/examples` | One working example per component. Some load sample photos from uiframe.dev |
| `docs` | One page per component: packages, props and an example |
| `tool` | The command line tool and MCP server |

To check the types: `npm install`, then `npm run typecheck`.

## Components

### Actions

- [Action button](docs/action-button.md): A button for a single save or publish that shows the work and the result where you pressed.
- [Action swap](docs/action-swap.md): One button that steps through related states in place, such as Follow and Following.
- [Button](docs/button.md): Starts one action, in four weights and three sizes, with a loading state that keeps its width.
- [Button group](docs/button-group.md): Related actions on the same thing, joined into one surface with a shared highlight.
- [Confirm morph](docs/confirm-morph.md): A button that asks, works, reports and offers undo in its own place instead of opening a dialog.
- [Context menu](docs/context-menu.md): Actions for one item, opened where you right-click, long press or press Shift F10.
- [Copy button](docs/copy-button.md): Copies a key, link or command and confirms it without changing width.
- [Dropdown menu](docs/dropdown-menu.md): A button that opens a list of commands, with checkable rows, choices, submenus and full keyboard movement.
- [Floating button group](docs/floating-button-group.md): A compact tray of tools for an editor or canvas, with one highlight that moves between buttons.
- [Hold to confirm](docs/hold-to-confirm.md): A button that commits only after the press is held, for actions a stray tap must not start.
- [Icon morph](docs/icon-morph.md): Eight two-state icons that change shape instead of swapping, for buttons that flip between two meanings.
- [Reactions](docs/reactions.md): A row of reaction counts people can join with one press, with a small picker for adding a new one.
- [Split button](docs/split-button.md): One default action, with its close variants a chevron away.
- [Swipe actions](docs/swipe-actions.md): List rows that reveal quick actions on a horizontal swipe, with the same actions in a menu for mouse and keyboard.
- [Theme switch](docs/theme-switch.md): A light and dark toggle that uncovers the new theme in a circle from the button and remembers the choice.
- [Theme switch, rise](docs/theme-switch-rise.md): A calm theme toggle for product headers, where the new appearance comes up from the bottom edge.
- [Theme switch, split](docs/theme-switch-split.md): A theme toggle that opens the new appearance from a seam down the middle of the window.
- [User menu](docs/user-menu.md): Account links, status, theme and sign out behind the avatar, as a bottom sheet on phones.

### Blocks

- [Command palette](docs/command-palette.md): A keyboard-first layer that finds pages and runs actions from one search field.
- [Comparison table](docs/comparison-table.md): Options side by side, feature by feature, with a switch that leaves only the differences.
- [Contact section](docs/contact-section.md): A checked contact form, a set of support channels, or offices with their local time.
- [Call to action](docs/cta-section.md): A closing invitation with one main action, centered, beside a visual or as a slim banner.
- [Empty states](docs/empty-states.md): One drawing that changes pose for no results, offline, caught up and not found, each with its next action.
- [FAQ section](docs/faq-section.md): Common questions answered in place, as one list, grouped by topic or searchable.
- [Centered login](docs/login-centered.md): A sign in page that leads with a passkey and falls back to an emailed code.
- [Logo marquee](docs/logo-marquee.md): A drifting row of logos that stops when someone wants to look, with a pause control.
- [Notification center](docs/notification-center.md): A bell with an unread count that opens a grouped inbox to read, act on and clear updates.
- [OTP input](docs/otp-input.md): Takes a one-time code cell by cell, or all at once from a paste or a text message.
- [Page header](docs/page-header.md): The top of a record or project page, folding into a compact bar as the content scrolls.
- [Plan comparison](docs/plan-comparison.md): Weighs plans side by side with a billing switch, a feature table and a differences-only view.
- [Sign up form](docs/signup-form.md): Creates an account with inline validation, a password strength reading and a confirmed end state.
- [Site footer](docs/site-footer.md): A page ending with link columns, legal links and an optional newsletter form, in three layouts.
- [Stats band](docs/stats-band.md): Headline figures that count up once, each with a small chart to back it up.

### Charts

- [Activity heatmap](docs/activity-heatmap.md): Shows a year of daily activity as a calendar of squares, for spotting rhythm, streaks and quiet weeks.
- [Bar chart](docs/bar-chart.md): Compares one measure across days or categories, with an average line and a headline that follows the bar you read.
- [Brush chart](docs/brush-chart.md): Explores a long daily series through a window you drag, resize or step with the keyboard.
- [Donut chart](docs/donut-chart.md): Splits a whole into its parts, with a legend that hides segments and a centre that reads the active one.
- [Gauge](docs/gauge.md): Shows one value against a known range, with named bands that say when it needs attention.
- [Line chart](docs/line-chart.md): Plots one or more measures over time with a shared crosshair, series toggles and smooth range changes.
- [Ridgeline](docs/ridgeline.md): Compares how values are spread across groups, one overlapping curve per group with its median and quartiles.
- [Slope chart](docs/slope-chart.md): Compares two moments for a handful of items, showing which rose, which fell and how their ranks moved.
- [Sparkline](docs/sparkline.md): A small trend line beside a number, readable point by point with the pointer or the keyboard.
- [Streamgraph](docs/streamgraph.md): Shows how the mix of several layers swells and thins over time, with any layer isolated on demand.
- [Treemap](docs/treemap.md): Sizes every part of a hierarchy by value and opens a branch to fill the view.
- [Waffle chart](docs/waffle-chart.md): Turns shares into a hundred countable squares that travel to their new group when the data changes.

### Data

- [Animated counter](docs/animated-counter.md): A number whose digits roll to each new value, so a change is easy to notice.
- [Avatar](docs/avatar.md): Identifies a person or account by photo, falling back to initials and then a neutral mark, with optional presence.
- [Avatar group](docs/avatar-group.md): Shows who is involved in a small overlapping stack, with the rest behind a count that opens the full list.
- [Badge](docs/badge.md): Labels a record with a short status or category, and updates in place when it changes.
- [Card](docs/card.md): Groups one item's picture, text and owner, and can open into a quick look.
- [Card stack](docs/card-stack.md): Decide on items one at a time by throwing a card left or right, with undo.
- [Carousel](docs/carousel.md): Browse a short row of equal items by swiping, dragging, arrow keys or buttons.
- [Chat thread](docs/chat-thread.md): A conversation with grouped messages, reactions, read receipts, typing and a composer that takes files.
- [Code block](docs/code-block.md): Show source code with light syntax colour, line numbers, marked lines and a copy button.
- [Empty state](docs/empty-state.md): Says why there is nothing to show and offers the next step.
- [Filter toolbar](docs/filter-toolbar.md): Shows the filters in use as removable chips and adds new ones from a two-step menu.
- [Image compare](docs/image-compare.md): Slide a divider across two versions of a picture to see what changed.
- [JSON viewer](docs/json-viewer.md): Inspect a JSON payload as a collapsible tree, search it, and copy any value or path.
- [Kbd](docs/kbd.md): Draws keys and shortcuts as caps for the reader's platform, and presses them down as the keys are used.
- [Metric card](docs/metric-card.md): One number with its change, its comparison and an optional trend line.
- [Pagination](docs/pagination.md): Numbered pages for long result sets, with a mark that glides to the current one.
- [Plan matrix](docs/plan-matrix.md): Every feature of every plan in folding groups, with plan names that stay in view and a switch that leaves only the differences.
- [Reorderable list](docs/reorderable-list.md): Put a short list in order by dragging a handle or with the keyboard alone.
- [Sortable data table](docs/sortable-data-table.md): Lists records in columns people can sort and select, and folds into rows on phones.
- [Status dot](docs/status-dot.md): A small mark for presence or service health that gives every status its own shape as well as a colour.
- [Timeline](docs/timeline.md): Follow what happened, newest first and grouped by day, and open an entry for its details.
- [Tree table](docs/tree-table.md): Compare nested records in columns, with sorting that keeps the hierarchy, linked checkboxes and children loaded on demand.
- [Tree view](docs/tree-view.md): Browse folders and nested items, with full arrow-key movement and one gliding selection.

### Disclosure

- [Accordion](docs/accordion.md): Stacked sections that open in place, one at a time or several together.
- [Bottom sheet](docs/bottom-sheet.md): A sheet that rises from the bottom edge, rests at a peek or full height and follows the finger.
- [Breadcrumb](docs/breadcrumb.md): Shows where a page sits in a hierarchy and leads back up.
- [Dialog](docs/dialog.md): A modal surface for a decision or short task that has to finish before the page continues.
- [Drawer](docs/drawer.md): A side panel for viewing or editing one item while the page behind keeps its place.
- [Expandable card](docs/expandable-card.md): A one-line summary that opens into its details in place.
- [Expandable text](docs/expandable-text.md): Holds long text to a few lines with a way to read the rest.
- [Hover card](docs/hover-card.md): Previews a person, record or link on hover without taking over the click.
- [Popover](docs/popover.md): A small anchored panel for settings, filters and short forms that do not block the page.
- [Resizable panels](docs/resizable-panels.md): Panels that share a space, with dividers to drag or move from the keyboard.
- [Scroll area](docs/scroll-area.md): Native scrolling with quiet overlay bars and edges that fade while there is more to see.
- [Tabs](docs/tabs.md): Switches between peer views of the same subject.
- [Tooltip](docs/tooltip.md): Names or explains a control on hover and keyboard focus.

### Feedback

- [Alert](docs/alert.md): Keeps an important message in the page, with its actions and a way to dismiss it.
- [Announcement bar](docs/announcement-bar.md): A slim bar for site-wide news that can rotate messages and count down.
- [Cookie consent](docs/cookie-consent.md): Asks for optional cookie categories and keeps the choice easy to change.
- [Countdown](docs/countdown.md): Counts down to a moment and turns into a finished state when it passes.
- [Onboarding checklist](docs/onboarding-checklist.md): Guides a new workspace through setup, one step at a time.
- [Progress](docs/progress.md): Shows how much of a task is done, or that work goes on when the amount is unknown.
- [Skeleton](docs/skeleton.md): Holds the shape of content while it loads, so nothing jumps when it arrives.
- [Stepper](docs/stepper.md): Shows where someone is in a fixed sequence of steps and lets them go back.
- [Toast](docs/toast.md): One short confirmation at the edge of the screen, driven by local state.
- [Toast stack](docs/toast-stack.md): A queue of short results raised from anywhere, stacked until you reach for them.
- [Usage meter](docs/usage-meter.md): Shows what fills an allowance and how close it is to the limit.

### Inputs

- [Billing toggle](docs/billing-toggle.md): Switches a price list between billing periods and shows what the longer one saves.
- [Calendar](docs/calendar.md): An always-visible month grid for picking a day or a range, with blocked days, limits and full keyboard travel.
- [Checkbox](docs/checkbox.md): Turns one independent choice on or off, or shows that only part of a set is selected.
- [Chip group](docs/chip-group.md): Narrows a list with filter chips that fold away when there are many.
- [Color picker](docs/color-picker.md): Chooses a color by eye or by value, with opacity, a contrast check and saved swatches.
- [Combobox](docs/combobox.md): Finds and picks one value from a long list by typing part of it.
- [Date picker](docs/date-picker.md): A form field that opens a calendar and shows the chosen day in the reader's own date format.
- [Date range picker](docs/date-range-picker.md): Picks a start and end date together, with shortcuts for common periods and a draft that only counts once applied.
- [Elastic slider](docs/elastic-slider.md): A tactile slider that clicks into its marks and stretches when it is pulled past either end.
- [Expanding search](docs/expanding-search.md): A search button that grows into a field with grouped results, for headers with little room.
- [File dropzone](docs/file-dropzone.md): Collects files by drop, paste or picker, checks type and size, and explains each one it turns down.
- [Form field](docs/form-field.md): Gives any control a label, a hint and an error message, wired for screen readers.
- [Inline edit](docs/inline-edit.md): Text that turns into a field in place, saves on its own and offers a retry when saving fails.
- [Input](docs/input.md): Takes a single line of text, with clear invalid, read-only and disabled states.
- [Input group](docs/input-group.md): One field that joins an input with fixed text, icons, a picker and actions such as copy, reveal and clear.
- [Mention input](docs/mention-input.md): A message box where @people and #channels become single tokens that keep their ids.
- [Money input](docs/money-input.md): A currency amount that groups digits as you type and stores exact minor units.
- [Morph select](docs/morph-select.md): A compact select whose trigger grows into its own list, with groups, icons and search.
- [Multi-select](docs/multi-select.md): Picks several values from a list and sums them up as chips in one row.
- [Number field](docs/number-field.md): A bounded number people can type, nudge, hold or drag, with its unit and limits in view.
- [Password field](docs/password-field.md): A password input with a reveal toggle and a Caps Lock warning.
- [Password strength](docs/password-strength.md): A new-password field that scores the password on the device and checks off each rule while it is typed.
- [Phone input](docs/phone-input.md): A phone number field with a searchable country list, live spacing and an international value to store.
- [Radio cards](docs/radio-cards.md): Compares richer choices such as plans or delivery speeds side by side and picks one.
- [Radio group](docs/radio-group.md): Shows a few mutually exclusive choices at once, each with room for an explanation.
- [Range histogram slider](docs/range-histogram-slider.md): A minimum and maximum filter drawn over the data it filters, so people can see where the values are.
- [Rating](docs/rating.md): Collects or shows a score in whole or half stars.
- [Rich text editor](docs/rich-text-editor.md): Formatted notes and comments with a toolbar, shortcuts and clean HTML in and out.
- [Ruler slider](docs/ruler-slider.md): A tape measure that slides under a fixed needle, for measurements where every tick counts.
- [Scrub input](docs/scrub-input.md): A compact inspector field: drag the label to tune a number, or type a value, a unit or a sum.
- [Search field](docs/search-field.md): Searches a list in place, with a clear button, a busy sign and a keyboard shortcut.
- [Segmented control](docs/segmented-control.md): Switches between a few short options with a highlight that slides to the choice.
- [Select menu](docs/select.md): Picks one value from a designed option list with icons, descriptions and groups.
- [Shortcut recorder](docs/shortcut-recorder.md): Records a key combination, warns when it is already taken, and lists every shortcut in a searchable sheet.
- [Signature pad](docs/signature-pad.md): Captures a drawn or typed signature and hands it over as a cropped PNG.
- [Slider](docs/slider.md): Sets an approximate value or a range by dragging, with marks, a live readout and exact keyboard steps.
- [Switch](docs/switch.md): Turns a setting on or off with immediate effect.
- [Tag input](docs/tag-input.md): Collects a free-form list of short values, one tag at a time or pasted together.
- [Textarea](docs/textarea.md): Takes longer text such as notes and comments, and can be resized.
- [Time picker](docs/time-picker.md): A field for a time of day at a fixed interval, with typing, opening hours and taken slots.
- [Toggle group](docs/toggle-group.md): Keeps a compact row of view or formatting toggles, one at a time or several together.

### Text

- [In-view title](docs/in-view-title.md): Reveals a section title the first time it scrolls into view, in one of five styles.
- [Slot text](docs/slot-text.md): Rolls each character of a number or label into its new value like a reel.
- [Text morph](docs/text-morph.md): Turns one short label into the next while the letters they share glide into place.
- [Text reveal](docs/text-reveal.md): Brings a headline in word by word as the page opens.
- [Text shimmer](docs/text-shimmer.md): Passes a soft light over a status line while work is going on.
- [Wave text](docs/wave-text.md): Sends a wave through the letters of a heading on hover, on sight or on demand.

## UIFrame Pro

Pro is a separate, paid catalog at [uiframe.dev](https://uiframe.dev). Its source is not in this repository.

## Licence

MIT. The text is in [LICENSE](LICENSE).
