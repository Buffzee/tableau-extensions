# Bar List Plus for Tableau

Bars or a donut for one dimension, with value and share of the total. Every member keeps the color you pick for it.

![Orders by status as bars and as a donut](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/bar-list/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/bar-list/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag a dimension to **Category** and one or more measures to **Measures**.
4. **Format Extension → Members**: pick the colors.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Category | One bar per member. Up to 4 dimensions for drill-down. |
| Measures | Up to 10. Viewers switch between them with buttons. |
| Breakdown | Optional. Splits every bar into colored segments. |
| Target | Optional. A marker on each bar. |

## Settings

| Tab | What you set |
|---|---|
| KPIs | Name, number format and % of total of each measure, calculated KPIs, which one shows first |
| Chart | Bars or donut, sort, Top N and Others, drill-down, labels, bar shape, track, color mode |
| Members | Color, order and tooltip note of each member of Category, color and order of each member of Breakdown |
| Look | Title, Info text (ⓘ), download button (⬇), subtitle with `{Parameter Name}`, font, text sizes and colors, background |
| Presets | Save a look, make it the default on this computer, or copy it to another sheet as a style code |

## How it works

- **Member colors** follow the exact name. The first time you change something in Format Extension, every listed member's color is saved, so a new member can't change the others. The list shows up to 80 members; more keep automatic colors. Null and Unknown are grey unless you pick a color.
- **Color mode:** picking a member color turns on *A color per member*. A Breakdown and a donut always use member colors. Sub-bars take a lighter shade of their parent.
- **My order:** members not in your order come after it, A → Z. With Top N, the top members are chosen by value and shown in your order.
- **Donut:** the first level of Category, for counts and sums. An average, ratio, percentage or negative value is drawn as bars.
- **% of total** is the share of all members before Top N. It is hidden for averages, percentages and formulas.
- **Click** a bar or a part to select it in Tableau for dashboard actions; Cmd / Ctrl + click adds more. Click it again, or an empty spot, to clear.
- **Parent bars** add up their sub-bars. That is right for counts and sums, not for `COUNTD`.

## Credits

Modified copy of [Bar List](https://github.com/munshi4533/tableau-extensions) 1.4.0 by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.9.5**: Put the names in order by dragging them, or type a position number. The arrows are gone.
- **1.9.4**: Does not read its data again when somebody presses Why? on a KPI Card.
- **1.9.3**: *Copy style code* works in windows that block the browser's clipboard.
- **1.9.2**: A pasted style code can also set the chart type, the order, notes, title and info text. *Copy style code* still leaves them out.
- **1.9.1**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.9.0**: donut: *Next to each slice* (Chart → Names and values) puts each name beside its slice, joined by a line or an arrow. Names in the list beside the donut break only between words; when the list is narrow, the value goes under the name.
- **1.8.0**: ⬇ next to the title (Look → Download button): the rows behind the bars as a file. Needs [Raw Data Export](../raw-data/).
- **1.7.0**: *Color of the ⓘ* and *Filled ⓘ* (next to Info text); the ⓘ is darker by default.
- **1.6.0**: *Font* (Look → Text): Lato, which comes with the extension, or Segoe UI, Benton Sans, Inter, Arial, Helvetica, Georgia. Lato is now the default.
- **1.5.1**: *Chart → Legend* hides or shows the color names, for bars with a Breakdown and for the donut.
- **1.5.0**: First version of this copy.
  - *Members* tab: a color, an order and a tooltip note per member, tied to its name. Colors and order for Breakdown too.
  - *Donut*, with the same colors, order, tooltips and clicks as the bars.
  - *Info text*: an ⓘ next to the title.
  - The style code carries member colors to other sheets.
  - The chart no longer blinks to "No data" while Tableau is still applying a filter.
