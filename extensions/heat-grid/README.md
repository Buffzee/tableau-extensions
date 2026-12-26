# Heat Grid for Tableau

Two fields as a grid of cells that get darker with the number, such as weekday by hour. A curve on top adds up the columns, small bars at the side the rows.

![Orders by weekday and hour, darkest in the evening, with a curve on top and the share of each day.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/heat-grid/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/heat-grid/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the weekday to **Rows**: right-click the date, then More → Weekday, Discrete.
4. Drag the hour to **Columns**: More → Hour, Discrete.
5. Drag the number to **Value**.
6. Drag the number of days to **Average per** (optional).

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Rows | The rows, e.g. the weekday |
| Columns | The columns, e.g. the hour |
| Value | The number that colors the cells |
| Average per | Optional. The number of days |

## Settings

| Tab | What you set |
|---|---|
| Grid | Colors, corners, first day of the week, numbers in the cells, curve and bars |
| Rows | Other names and the order, for rows that are not weekdays |
| Words | Title, Info text (ⓘ), the sentence under the chart, small lines, legend, where the ⓘ and ⬇ stand |
| Look | Font, text size, background, motion, download button |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **Hours and weekdays** are always complete: an hour without cases is an empty cell, not a missing column.
- **Averages** divide by the largest number of days in the row, so a quiet hour does not count fewer days.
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
