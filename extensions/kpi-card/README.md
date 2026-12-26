# KPI Card + Info for Tableau

KPI cards for Tableau, each with its own explanation. Drop a date and your measures: month to date, last month, change and trend are worked out for you.

![Four KPI cards, with the info text of Orders open](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/kpi-card/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/kpi-card/dev/preview.html)**

## What it does

- **Info text per card:** an ⓘ beside the name explains the number on hover. Works for calculated KPIs, and in Arabic.
- **Periods without calculations:** last day, MTD, last month, YTD or total, each with the right comparison.
- **Correct ratios:** `[Profit] / [Sales]` adds up both parts for the period, then divides.
- **Charts:** mini trend, bars, line or running total, per card.
- **Split bar:** what a total is made of, for example open orders by age, inside its card.
- **Fair comparison when last month is incomplete:** daily averages, clearly labelled.
- **Targets and status colors**, lists to filter the cards, and clicks that drive dashboard actions.

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag a day-level date to **Date** and your measures to **Measures**.
4. **Format Extension → Cards → Info text**: write what each number means.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Add an info text

| Write it once in Format Extension | Viewers see it on hover |
|---|---|
| ![Format window with the Info text box](guide-images/format-cards.png) | ![Info text open on a card](guide-images/info-text.png) |

## Tableau Server and Cloud

An administrator allows this address once, with full data access:

```
https://buffzee.github.io/tableau-extensions/extensions/kpi-card/
```

The extension runs inside Tableau and its code makes no network calls, so your data is not sent anywhere.

## All settings

1. Marks card → **Viz Extensions** → KPI Card.
2. **Date**: a day-level date, e.g. `DAY(Disbursement Date)` or the exact date.
3. **Measures**: your basic measures, e.g. `SUM(Loan Amount)`, `CNT(Loans)`, `SUM(Outstanding Balance)`, `SUM(Target Amount)`. One card each.
4. **Format Extension** (or right-click the cards):
   - **Cards**
     - **Combine days** per measure: *Sum* for amounts and counts, *Latest value* for balances or stock (outstanding, active customers), *Average*, *Highest*, *Lowest*.
     - **+ Calculated KPI**: a formula over the measures, e.g. `[Loan Amount] / [Loans]`. Each part is rolled up for the period first, then the formula runs.
     - Per card: name, color, its own period, *higher / lower is better*, number format (as in Tableau, K / M / Mn / B, %, prefix, suffix) and target.
     - **Info text** (optional): shows ⓘ next to the card name; hovering it shows the text. Works for calculated KPIs too; empty = no ⓘ.
     - Use ▲ ▼ to change the order and *Hide* to hide input measures.
   - **Big number**: Last day, MTD, Last month, YTD or Total (all dates); compare with previous day / LMTD / previous month (automatic) or the same period last year; viewer buttons; small values for the other periods; target bar; mini trend line.
   - **Chart**: mini trend line, bars per date + running total, bars, line, running total or none (per card in Cards). Dates: all, or the last N months or days. The running total adds up over all dates or restarts each month (MTD) or year (YTD).
   - **Look**: title, cards per row, alignment, card shape (eight looks, or your own corners, color bar, outline and shadow), font, text sizes, color of the ⓘ, background, glass.

## How the numbers are calculated

- **Last day** is the latest date in the data that has a value for the cards shown. A target table running into the future doesn't move it.
- **MTD** runs from the 1st of that month to the last day and is compared with **LMTD**, the same days of last month.
- **Last month** is the full previous month, compared with the month before.
- **YTD** runs from 1 January to the last day and is compared with **LYTD**, the same days last year. A fixed monthly target becomes monthly × 12, with a pace marker.
- A comparison is only shown when the data covers the whole comparison period (e.g. LYTD needs data from 1 January last year), unless *If the comparison period is incomplete* is set to *Compare daily averages*:
  - The days that exist in the previous month (MTD), previous year (YTD) or comparison period (Last month, Same period last year) are used, at least 7 of them.
  - Sums are divided by the calendar days of each period. Ratios, averages and balances are compared as they are. A formula is tested: if doubling its summed parts doubles it, it is a sum; if nothing changes, it is a ratio; anything else shows no comparison.
  - The date must be at DAY level.
- **Calculated KPI, MTD Average Loan Size:** `sum(Loan Amount, 1st–8th) ÷ sum(Loans, 1st–8th)`, not an average of daily averages.
- **Formula functions:** `SUM(x)` (accepted, has no effect), `ABS`, `MIN`, `MAX`, `ROUND(x, digits)`, `ZN(x)` (empty → 0), `IFNULL(x, y)`, `DAYS()` (days with data in the period, e.g. `[Loan Amount] / DAYS()` = average per day). Dividing by zero shows "–".
- **Targets:**
  - *Fixed monthly number* (`1200 Mn`, `1.2B`, `4500`): for Sum measures, MTD shows progress toward the full month with a marker for where you should be today, and Last day uses the monthly target ÷ days in the month. Balances, averages and ratios are compared with the number as it is.
  - *A measure on the shelf* is rolled up over the same days (MTD target to date).
  - *Formula*: any formula, e.g. `[Target Amount] * 1.1`.
- **Mini trend line** (length set in Format → Big number):
  - Month by month (3–36 months, default 12) is like for like: with MTD, each month covers the same days (1st–8th); with Last month, full months.
  - Day by day shows the last 7–365 days (default 30).
- **Distinct counts** (COUNTD, e.g. unique customers) can't be added across days, because the same customer counts every day. Use *Latest value*, or build the MTD distinct count in Tableau.
- If the date is at **MONTH** level, the periods become *This month* and *Last month*.

## Dashboard actions

Clicking a bar or a trend-line point selects the marks of that date (a point on the month-by-month trend selects all days of that month). In Tableau: **Dashboard → Actions → Add Action → Filter**, Source sheet = the KPI Card sheet, Run action on **Select**, choose the target sheets. If the target sheets use a different date field, pick **Selected fields** and map the KPI Card's date to each target's date.

## Credits

Modified copy of [KPI Card 1.9.0](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. The info text and the guide were added here. All pictures use made-up data.

## Version history
- **1.19.0**: A second fact beside the number, such as how many of the customers have ordered. A share as a percent in the lines of a card: `{[Returns] / [Orders] %}` becomes 3.4%.
- **1.18.2**: Put the cards in order by dragging them, or type a position number. The arrows are gone.
- **1.18.1**: Why? button: a drop that is over is no longer called Slowly falling.
- **1.18.0**: The Why? button says whether the number still moves: Steady now, Falling. Why?, Slowly falling. Why?, No real change, Too early to say (Look → Why? button, can be switched off). It uses the days the sheet already has.
- **1.17.0**: **Why?** beside a change (Look → Why? button): opens a window that shows which groups made the number go up or down. Needs [Why?](../why/). Per card: another name, or no button.
- **1.16.2**: *Copy style code* works in windows that block the browser's clipboard.
- **1.16.1**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.16.0**: Per card: a line under the number with other numbers in it (`{Orders}`, `{[Sales] / [Orders]}`), the chart next to the number, the highest day and the dates of the mini trend, a split bar at the bottom under any chart (with a text above it, and shares instead of numbers), the big number in the card color. *Color bar → In front of the name*. A style code (Look) copies the whole setup to another sheet. Everything is off by default.
- **1.15.0**: ⬇ on every card (Look → Download button): the rows behind its number as a file, for the period on show. Needs [Raw Data Export](../raw-data/). Per card: another set, or no button.
- **1.14.0**: *Card shape* (Look): eight looks, plus corners, color bar, outline and shadow. The color bar follows the round corners, and a card without it has its outline all the way round. Card names up to 32, details up to 20; the big number makes room. Color of the ⓘ, or the color of each card. *Glass* in five strengths, and *Leave room for the period buttons*.
- **1.13.0**: *Font* (Look → Text): Lato, which comes with the extension, or Segoe UI, Benton Sans, Inter, Arial, Helvetica, Georgia. Lato is now the default.
- **1.12.1**: Each split bar label starts under its own color. When a piece is too narrow, its label ends under it instead.
- **1.12.0**: *Bar thickness* for the split bar: thin (as before) to huge, or fill the card.
- **1.11.0**: *Split bar* (Cards → Chart): the number split into up to 6 measures, with labels, values and colors; what is missing shows as Other. *If the comparison period is incomplete* (Big number, or per card): compare daily averages instead of hiding the change. Both are off by default.
- **1.10.0**: *Info text* per card (Format → Cards): ⓘ next to the name with your own explanation on hover. Line breaks and Arabic text work. The numbers tooltip on the rest of the card is unchanged.
- **1.9.0**: Standard kit (shared with every extension): **Filters** shelf (new, optional): up to 10 dimensions, each a drop-down on the chart with Show all · Unselect all, search and "only"; each list shows only the values the other drop-downs leave. Sums add up across them; unique counts / averages need one value picked (a note says so). Needs the extension re-added from the new .trex. Day ranges read DD-MMM-YY (01-Nov-26 – 08-Nov-26); Format → Date format (Classic keeps 1–8 Nov 2026).
- **1.8.7**: Click a day / week / month / year and the big number shows that selection, also with one dashboard filter action that targets every sheet (KPI Card included): the card keeps all its dates instead of shrinking to the clicked one; clicking another bar clears and re-selects automatically. Clicks made while the card reloads are sent once it is done.
- **1.8.6**: A dashboard filter that leaves no rows shows "No data for the current filters" instead of a blank card.
- **1.8.5**: More reliable check that a reload comes from your own click (no "Updating…" fade over the bar you just clicked).
- **1.8.4**: Clicking a bar on Tableau Server no longer fades the whole card (the "Updating…" fade is only for changes coming from other sheets); the bars you didn't click turn grey. "Loading…" placeholder while the dashboard opens.
- **1.8.3**: On Tableau Server, a slow first filter action no longer blanks the cards: they stay visible (faded, with "Updating…") while Tableau finishes the query, then update. "No data" only appears if the filter really leaves nothing.
- **1.8.2**: Smoother when other sheets filter the cards (dashboard actions): no blank "No data" flash while Tableau applies the filter, and no redraw when the data didn't change.
- **1.8.1**: The clicked card's big number shows the selected month / day ("Selected · Nov 2026"), including calculated KPIs and several selected months; it goes back to the period when the selection is cleared.
- **1.8.0**: Click a bar (or a point on the mini trend line) to select that day or month in Tableau, so dashboard filter and highlight actions work from KPI Card. Cmd / Ctrl + click adds more; click again or on an empty spot to clear.
- **1.7.0**: Card fill (Look → Background): White, Transparent, Glass (see-through white) or a custom color, so the dashboard background shows through; card border and top color bar can be switched off.
- **1.6.1**: Follows parameter and filter changes reliably (e.g. a Day / Month / Quarter / Year switch inside the Date calculation), even when Tableau doesn't send its "data changed" signal. Date ranges show the year on both ends when they cross years ("Oct 2024 – Nov 2026", "Jan – Nov 2026", "Q1 – Q4 2026", "2025 – 2026").
- **1.6.0**: The status icon hides itself when there is nothing to compare (e.g. Total); per card Icon = Automatic / Always / Hide. Look → Text: size, weight (Regular / Semibold / Bold / Extra bold) and color for the big number, card name and details.
- **1.5.0**: *Status icon*, a round trend icon left of the big number. The arrow shows direction, the color shows status: by change (with an optional flat band for yellow), by value thresholds, or by % of target (against pace for MTD/YTD). Leave yellow empty for green / red only. Soft or solid icon; optionally color the big number.
- **1.4.0**: Line style Extra smooth (default), Smooth or Straight, for every line and the mini trend. Rounded bars (top and bottom) on by default. Both in Format → Chart.
- **1.3.0**: *Chart* tab. Each card can show a mini trend line, **bars per date + running total** (two scales, like a funnel dashboard), bars, a line or a running total, with date labels, a legend and per-card bar and line colors. The running total can add up over all dates or restart each month or year. Ratios run "to date" (e.g. approved so far ÷ submitted so far). New period **Total (all dates)**. *Periods to offer* chooses which buttons and small values appear.
- **1.2.0**: YTD (year to date) as a big-number period and viewer button, compared with LYTD (same days last year); YTD trend line shows the year building up month by month. Viewer buttons can be hidden (Format → Big number).
- **1.1.1**: The mini trend line fills the space under the numbers (it was capped small); size option Fill / Large / Medium / Small.
- **1.1.0**: Choose how much history the mini trend line shows: months (3–36) and days (7–365), in Format → Big number.
- **1.0.0**: First release.
