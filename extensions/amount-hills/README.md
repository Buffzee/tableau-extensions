# Amount Hills for Tableau

Which amounts do people pick? Hills along a line of amounts, colored by group. Round numbers stand out as peaks.

![Hills of order values in three colors with the highest peak at 100.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/amount-hills/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/amount-hills/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the amount to **Amount**. Make it a dimension first: right-click → Dimension.
4. Drag a field to **Group** for the colors (optional).
5. Drag the number of cases to **Count**.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Amount | The amount, as a dimension |
| Group | Optional. The groups, one color each |
| Count | The number of cases |

## Settings

| Tab | What you set |
|---|---|
| Hills | Spacing, first and last amount, smoothness, height, marked amounts |
| Groups | Color, name and order of the groups |
| Words | Title, Info text (ⓘ), the sentence under the chart, small lines, legend, where the ⓘ and ⬇ stand |
| Look | Font, text size, background, motion, download button |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **The hills are a little smoothed**, so that single amounts can be seen. The numbers on hover are exact.
- **Automatic range:** the picture leaves out the most extreme 1%. The numbers count everyone.
- **Up to 60,000** different amounts and groups are read.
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
