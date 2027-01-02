# Echno design system

The plan every screen follows. Tokens live in `app/globals.css`, and the shared
components in `components/` apply them.

## Principles

1. **The page says where you are.** One header per page holds the section's
   icon, the title, the context and the page's main action.
2. **One thing is lit.** The signal colour marks the current page and the main
   action. If two things on a surface use it, one of them is wrong.
3. **Depth means something.** Higher surfaces are nearer the reader. Shadow is
   never decoration.
4. **Colour is never the only cue.** Status also has a label or an icon.

## Three colours, three jobs

| Role   | Token     | Used for                                      |
| ------ | --------- | --------------------------------------------- |
| Deep   | `deep`    | Sidebar, section icon tiles, phone navigation |
| Action | `primary` | Buttons, links, selection, focus              |
| Signal | `signal`  | Current page, section icon, alert figure      |

| Palette             | Deep        | Action     | Signal        |
| ------------------- | ----------- | ---------- | ------------- |
| Blueprint (default) | Petrol navy | Steel blue | Hi-vis orange |
| Harbour             | Deep teal   | Teal       | Soft coral    |
| Sage                | Pine        | Sage green | Sand          |
| Dusk                | Night blue  | Dusty blue | Apricot       |
| Heather             | Plum        | Heather    | Apricot       |
| Clay                | Umber       | Terracotta | Straw         |
| Slate               | Graphite    | Blue grey  | Sand          |

The colours are meant to be easy on the eyes. The six besides Blueprint keep
its lightness steps at about half its chroma. A new palette should do the same:
no bright action or signal colour, and a page background that is almost grey.

Neutrals are tinted toward the palette. Red, green and amber are reserved for
status and mean the same in every palette. Avoid large blocks of the action
colour: it belongs on controls.

## Dark mode

One recipe serves every palette. Surfaces carry a trace of the palette's own tint
(`--tint`) and get lighter as they come nearer: sidebar, page, card, control.
Nothing is near black or near white, and colours are pastel rather than vivid.
`--status-c` turns down the red, amber and green ramps in the same way.

## Depth

| Level  | Utility       | Used for                             |
| ------ | ------------- | ------------------------------------ |
| Well   | `shadow-well` | Inputs, tab tracks, progress tracks  |
| Rest   | `shadow-xs`   | Secondary buttons                    |
| Raised | `shadow-sm`   | Page headers, cards, tiles, toolbars |
| Hover  | `shadow-md`   | Interactive tiles on hover           |
| Float  | `shadow-lg`   | Menus, dialogs, toasts               |

A card inside a card is flat.

Every card, tile and header inside the app is plain: `bg-card` with a border,
no gradient, no pattern and no colour fill. Status shows in an icon chip, a
badge or the figure itself, so a page of cards reads as one set.

## Spacing

One step is used for each job, on every page.

| Where                                     | Size                     |
| ----------------------------------------- | ------------------------ |
| Between the blocks of a page              | `space-y-4 sm:space-y-6` |
| Between cards, tiles and fields in a grid | `gap-4`                  |
| Inside a card                             | 20px (`p-5`)             |
| Card toolbar and card footer              | `px-5 py-3`              |
| An empty or loading card                  | `py-8`                   |

- A page's root is `<div className="space-y-4 sm:space-y-6">`. The layout owns
  the outer margin and the width, so a page sets neither.
- `Card` owns its padding. `CardHeader` and `CardContent` add only the sides, so
  do not put `p-4` or `pt-6` on them.
- A card with a toolbar or a table runs to its edges:
  `<Card className="gap-0 overflow-hidden py-0">`, a `CardHeader` with
  `border-b py-3`, and `CardContent` with `p-0`, or `py-5` for plain content.

## Roundness

| Shape                                        | Utility        |
| -------------------------------------------- | -------------- |
| Cards, page headers, dialogs                 | `rounded-xl`   |
| Buttons, fields, menus, panels inside a card | `rounded-lg`   |
| Checkboxes, menu rows and other small parts  | `rounded-sm`   |
| Avatars, badges, progress bars               | `rounded-full` |

`rounded-md`, `rounded-2xl` and `rounded-3xl` are not used in the app.

## Page anatomy

1. `PageHeader`, with the page's buttons in `actions`. Never place a button
   beside the header; it squeezes the panel. It finds the section's icon from
   the sidebar entry, so pass `avatar` only for a person or a logo. The
   description is one short sentence; longer rules go in `help` as a `HelpNote`.
2. `ActionRibbon` for frequent operations, where there are several.
3. Tabs, where the page has them. Never above the header.
4. `StatTileGrid` for headline figures.
5. `FilterBar`, a card holding one labelled `FilterField` per filter. Filters
   never sit on the page background. Pass `onClear` only while one is set.
6. Cards, tables or a form. A form uses the page's full width, with its fields
   in a grid, rather than a narrow column beside a blank strip.

Every list has the same four states, each inside the list's own card:

| State             | Component                           | Says                                       |
| ----------------- | ----------------------------------- | ------------------------------------------ |
| Loading           | `ListSkeleton`                      | `PageSkeleton` if the whole page waits     |
| Failed            | `ErrorState`                        | What failed, and offers to try again       |
| Nothing yet       | `EmptyState`                        | What will appear here, and the next action |
| Filtered to empty | `EmptyState` with a button to clear | That the filters are the reason            |

A failed request never shows a zero or reads as an empty list. Use
`size="compact"` for an empty panel inside a larger card.

A page that reads one project at a time opens on a project; it never asks for
one first. `useSelectedProject` takes the project in the URL, then the one last
worked in, then the first with work under way. `ProjectFilter` changes it.

## Fields

One look comes from `components/shadcn/field-styles.ts`: a 36px well with the
`input` edge, an action-coloured edge on hover, a soft ring on focus, a red edge
when `aria-invalid`, and a flat muted fill when disabled or read-only.

- **Numbers.** `<Input type="number">`. It can be emptied, selects itself on
  focus, and steps with the arrow keys (Shift for ten) or its own buttons. Pass
  the real `step`, `min` and `max`. Add `blankZero` on a new record, where 0 is
  only a starting value; never on an edit form, where a stored 0 is an answer.
  Add `allowSigned` only where the value can go below zero.
- **Units.** `prefix="₹"`, `suffix="%"`. Do not lay an icon over the field.
- **Dates and times.** `DatePicker`, `DateRangePicker` and `MonthPicker` from
  `components/shadcn/date-picker`, `TimePicker` and `DateTimePicker` from
  `components/shadcn/time-picker`. They hold the strings the native inputs held
  (`yyyy-MM-dd`, `HH:mm`, `yyyy-MM-ddTHH:mm`, `yyyy-MM`) and call
  `onChange(value)`. Use `DateRangePicker` for a From and To filter, and
  `clearable={false}` where the form cannot hold an empty date. Never use a
  native date or time input, and never read the day with `toISOString()`.
- **Label, hint, error.** `FormField` spaces them: label, control, then a hint or
  the error in its place.

## Rules for new code

- Use role tokens (`bg-card`, `text-muted-foreground`, `bg-primary`), not hex.
- Older code names Tailwind colours directly. Those scales are remapped to the
  palette, so `text-zinc-500` and `bg-blue-100` follow the theme.
- Charts use `CHART_PALETTE` or the `--chart-*` tokens.
- On a deep surface, set `dark on-deep` on the container.
- A record page that builds its own header uses `page-panel p-5` and
  `page-title`, so it matches `PageHeader`.
- Text needs 4.5:1 contrast; control edges and chart marks need 3:1.
- Transitions run 150 to 200 ms and respect reduced motion.

## Shared pieces for figures

- Headline figures: `StatTile` in a `StatTileGrid`, from
  `components/shared/stat-tiles.tsx`. Never hand-build a strip. Only red and
  amber colour the number, because only those ask for a look.
- A total and its parts: `BreakdownCard`, one bar cut by share.
- A ranking: `MeterList`, a bar per named row. Prefer it to radial, radar and
  tree-map charts, which need a legend to be read.
- Colours that come from data, such as an issue type: `hueBadge`.
- Stored codes without a label map: `enumLabel`. Never show `BANK_TRANSFER`.
- An icon-only button always has an `aria-label` that says what it does.

## Dropdowns

Use `Select` from `components/shadcn/select.tsx` for single-choice fields
and local filters. The trigger uses the same field styling as `Input`. Use
`size="sm"` for compact toolbars. Keep an explicit field label or give the
trigger an accessible name. Set `SelectValue`'s placeholder for empty or
unavailable values.

Lists of eight or more options get a search field. Use the `searchable`
prop to override that threshold. Use `SelectGroup` and `SelectLabel` to
group related choices.

## Table selection

Pass IDs in displayed order to `useRowSelection`. Pass a view key derived
from search, filters, sorting and paging, and pass a null ID for any row that
cannot be selected. The shared checkbox props support Shift-click,
Option-click, Shift-Space and Shift-arrow selection. Use `TableSelectionBar`
for the count, clear action and bulk actions.

## Charts

Use `ChartCard` when a chart has its own title and `ChartContainer` to
embed a chart inside existing content. Reserve chart height with a chart
size or a height class. Use `ChartEmpty` when a chart needs a specific
empty message. Set loading and error messages independently of the plotted
data. Use the chart palette, and pair each series colour with a readable
label, symbol or line pattern.
