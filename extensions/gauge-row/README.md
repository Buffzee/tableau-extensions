# Gauge Row for Tableau

A gauge per group with the same three zones, for a number that has a good and a bad side. A line of your own stands under each gauge.

![Four gauges with green, amber and red zones: 12, 18.2, 8.3 and 0.8 times.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/gauge-row/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/gauge-row/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the groups to **Group** (optional).
4. Drag the number to **Value**, e.g. a median.
5. Drag other measures to **Numbers** (optional).

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Group | Optional. The groups, a gauge each |
| Value | The number the needle points at |
| Numbers | Optional. Up to 10 measures for the lines and the box on hover |

## Settings

| Tab | What you set |
|---|---|
| Gauges | Scale, zones with names and colors, unit, decimals, the lines under the gauges |
| Groups | Color, name and order of the groups |
| Words | Title, Info text (ⓘ), the sentence under the chart, small lines, legend, where the ⓘ and ⬇ stand |
| Look | Font, text size, background, motion, download button |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **All gauges share one scale**, so they can be compared.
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
