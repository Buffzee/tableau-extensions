# Range Lanes for Tableau

Where is the middle, and how far do the rest spread? A lane per group with a dot on a band, or a runner with the usual time and a slow one.

![Four lanes with a dot for the median and a band for the middle half.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/range-lanes/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/range-lanes/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the groups to **Group**.
4. Drag two or three measures to **Range**, in their order.
5. Drag a measure to **Beside it** (optional).

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Group | The groups, one lane each |
| Range | Three measures (low, middle, high) or two (middle, high) |
| Beside it | Optional. A number at the end of the lane |

## Settings

| Tab | What you set |
|---|---|
| Lanes | How numbers are written, spacing, range, all words |
| Groups | Color, name, order and small text of the groups |
| Words | Title, Info text (ⓘ), the sentence under the chart, small lines, legend, where the ⓘ and ⬇ stand |
| Look | Font, text size, background, motion, download button |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **The log scale** makes 1K to 10K as wide as 10K to 100K. Say so in the Info text.
- **Hover** shows what the picture leaves out, and every field on Tooltip or Detail. Counts and sums are added up over a mark; an average or a median is shown only for a single row, because it cannot be added up.
- **Click** a part to select its rows, for a filter action. Escape clears it.
- **Speed:** Tableau sends grouped rows only. No timers, no network calls.

## Credits

Data loading and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.3.1**: Put the names in order by dragging them, or type a position number. The arrows are gone. Clearer names on hover: a distinct count of an id is named after what it counts (Customers, not customer id), and a median or an average says so. When the fields on Range are in the wrong order, the sheet says so and names the right one.
- **1.3.0**: Simpler words for a band: the median, and what half of them have. Numbers on hover can carry a currency.
- **1.2.0**: Hover counts the rows at each mark of a runner, with three calculated fields (see the guide). Only one mark is drawn when both read the same. Simpler words in the legend, or words on the lanes instead.
- **1.1.0**: The legend says in plain words what the marks mean, and its marks carry the colors of all lanes. The hollow dot stays visible when both values are close. A pill with Percentile from the Measure menu, which Tableau cannot pass on, now says what to use instead: a calculated field.
- **1.0.2**: *Copy style code* works in windows that block the browser's clipboard.
- **1.0.1**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.0.0**: First version.
