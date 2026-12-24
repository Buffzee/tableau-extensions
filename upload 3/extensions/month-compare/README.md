# Month Compare Plus for Tableau

One KPI, day by day: this month against last month and the average of earlier months. It also works when your data starts in the middle of a month.

![This month, last month and the 3-month average](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/month-compare/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/month-compare/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag a day-level date to **Date** and one measure to **KPI**. For a ratio, drag the divisor to **Divide by**.
4. Keep at least five months on the sheet for the 3-month average.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## The lines

| Line | What it is |
|---|---|
| MTD | The month of the latest date, up to that date |
| Last month | Every day of the month before |
| Average | For each day of the month, the average of that day in the last 3, 6 or 9 months, or in months you choose. Last month is left out by default. Day 31 uses only months that have one. |

## Where the data starts

| Day | Daily | Average | Running total |
|---|---|---|---|
| Before the data starts | No line, "no data" in the tooltip | Left out | A month that is only partly covered is left out |
| After it, without rows | 0 | Counted as 0 | Adds 0 |
| After it, without rows, for a % field on its own | A gap | Left out | (no running total for a % field) |

The start is the first date on the sheet, whatever is picked in the chart's own lists. **Format Extension → KPI → Data starts on** sets it by hand, for example when a filter hides the first days. Rows before that date are then ignored.

A month without any rows on the sheet is treated as missing, not as zeros.

## Settings

| Tab | What you set |
|---|---|
| KPI | Name, number or percent, which months the average uses, Daily / Running total, data start, today, numbers above the chart, months in the tooltip |
| Lines | Show, color, style and width of each line, smoothing, shade, dots, axis, legend |
| Look | Title and its icon, Info text (ⓘ), download button (⬇), colors, tooltip, fonts, sizes, background |

- **Percentages:** values as 42.5%, changes in percentage points. Best with the numerator on KPI and the denominator on Divide by.
- **Unique counts** (`COUNTD`) are shown per day only, because they don't add up.
- **Today** is drawn lighter and left out of the numbers until it is complete.
- **Click a day** to select it in Tableau, for dashboard filter actions.
- **Filters:** up to 10 dimensions, each a list on the chart.

## Credits

Modified copy of [Month Compare](https://github.com/munshi4533/tableau-extensions) 1.4.0 by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.10.1**: *Copy style code* works in windows that block the browser's clipboard.
- **1.10.0**: **Copy style code** and **Paste style code…** (Look): the lines, colors, buttons and look of a finished sheet for another one. Its name, title and info text stay.
- **1.9.1**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.9.0**: ⬇ next to the title (Look → Download button): the rows behind the lines as a file. Needs [Raw Data Export](../raw-data/).
- **1.8.0**: *Color of the ⓘ* and *Filled ⓘ* (next to Info text); the ⓘ is darker by default.
- **1.7.0**: *Font* (Look → Text): Lato, which comes with the extension, or Segoe UI, Benton Sans, Inter, Arial, Helvetica, Georgia. Lato is now the default.
- **1.6.0**: *Info text* (Look): an ⓘ next to the title explains the chart on hover.
- **1.5.0**: First version of this copy.
  - Days before the data starts are missing, not 0: the lines start there and the average leaves them out.
  - Running totals leave out months the data only partly covers.
  - New setting *Data starts on*. A line under the chart says where the data starts.
  - A % field on its own leaves a gap on days without rows, and its numbers above the chart and title arrow use the average per day.
  - The chart resizes when the Filters lists appear above it.
