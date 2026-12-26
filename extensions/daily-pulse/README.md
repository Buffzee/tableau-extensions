# Daily Pulse for Tableau

One KPI per day since the start, split by the members of a dimension. A small group stays readable beside a big one.

![Orders per day as two lines, with the opening day marked and the tooltip of one day](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/daily-pulse/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/daily-pulse/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag a date to **Date**, a measure to **KPI** and a dimension to **Split by**.
4. **Format Extension → Members**: pick the colors.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Date | One date at day level: exact date or DAY(date) |
| KPI | One measure |
| Split by | Optional. One dimension; each member has its own color |
| Filters | Optional. Up to 10 dimensions, a drop-down each on the chart |

## Settings

| Tab | What you set |
|---|---|
| Chart | First view, day / week / month, buttons, last N days, first day of the week, incomplete last day, KPI name, whether it adds up, shapes and axes |
| Members | Color and order of each member |
| Highlights | Dated events, highest value, 7-day average, values on the columns, weekend, tooltip arrows |
| Look | Title, Info text (ⓘ), download button (⬇), legend, colors, tooltip, fonts, background |
| Presets | Ready-made looks, and a style code to copy a look to another sheet |

## How it works

- **Automatic grouping:** days while each has about 7 pixels, then weeks, then months. Weeks start on Sunday unless you change it.
- **Days without rows** count as 0 for a sum or a count. For an average, a percentage or a unique count they are a gap.
- **Change in the tooltip:** a day against the same weekday a week before, a week against the week before (a week in progress against the same days), a full month against the month before. Nothing is shown when either side is not complete.
- **7-day average:** the day and the 6 days before it, once all 7 are there. An incomplete last day is left out.
- **A day** next to the total leaves out an incomplete last day too.
- **Adds up over days:** automatic says no for `COUNTD`, `AVG`, `MEDIAN`, `MIN`, `MAX`, percentages and calculations named like a rate. Then there are only lines per day, without totals.
- **More than 8 members:** the biggest 7 are shown and the rest become Others.
- **Click** selects the period in Tableau for dashboard actions, only for the member shown alone if there is one. **Drag** zooms, for you only, until you reload the workbook.
- **Speed:** one SVG path per member and no timers. Three years of days redraw in about 4 ms in Chrome.

## Credits

Data loading, selection and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.3.4**: Put the names in order by dragging them, or type a position number. The arrows are gone.
- **1.3.3**: *Copy style code* works in windows that block the browser's clipboard.
- **1.3.2**: A pasted style code can also set the title and info text. *Copy style code* still leaves them out.
- **1.3.1**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.3.0**: ⬇ next to the title (Look → Download button): the rows of the days on show as a file. Needs [Raw Data Export](../raw-data/).
- **1.2.0**: *Color of the ⓘ* and *Filled ⓘ* (next to Info text); the ⓘ is darker by default.
- **1.1.0**: *Font* (Look → Text): Lato, which comes with the extension, or Segoe UI, Benton Sans, Inter, Arial, Helvetica, Georgia. Lato is now the default.
- **1.0.0**: First version.
