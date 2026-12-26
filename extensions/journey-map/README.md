# Journey Map for Tableau

Shows where people stop on the way through several steps: a line per group, like a metro map, with the share that stops at every station and the share that arrives.

![Four kinds of orders as metro lines. Orders from abroad lose 22% at the first station and 42% are delivered.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/journey-map/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/journey-map/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the groups to **Line**.
4. Drag the field with the last step of each case to **Last step**.
5. Drag the field that says stopped or waiting to **Outcome** (optional).
6. Drag the number of cases to **Count**.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Line | Optional. The groups, one line each |
| Last step | The last step each case reached |
| Outcome | Optional. Tells waiting cases from stopped ones |
| Count | The number of cases |

## Settings

| Tab | What you set |
|---|---|
| Steps | The steps in order, words and colors of stopped and waiting |
| Lines | Color, name and order of the lines, small text, steps they always pass |
| Words | Title, Info text (ⓘ), the sentence under the chart, small lines, legend, where the ⓘ and ⬇ stand |
| Look | Font, text size, background, motion, download button |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **Shares** are always of all cases of the line, so the red and amber labels and the end add up to 100%.
- **A step nobody listed** still gets a station.
- **Hover** shows what the picture leaves out, and every field on Tooltip or Detail. Counts and sums are added up over a mark; an average or a median is shown only for a single row, because it cannot be added up.
- **Click** a part to select its rows, for a filter action. Escape clears it.
- **Speed:** Tableau sends grouped rows only. No timers, no network calls.

## Credits

Data loading and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.0.3**: Put the names in order by dragging them, or type a position number. The arrows are gone. Clearer names on hover: a distinct count of an id is named after what it counts (Customers, not customer id), and a median or an average says so.
- **1.0.2**: *Copy style code* works in windows that block the browser's clipboard.
- **1.0.1**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.0.0**: First version.
