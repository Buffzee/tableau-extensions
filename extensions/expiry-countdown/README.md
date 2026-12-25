# Expiry Countdown for Tableau

Open cases as dots, a lane for every day they have been waiting, up to the flag where they expire. Above them, a line with the average and the longest wait.

![Returns waiting for a check: dots in six lanes from green to red, with a red flag after day 5.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/expiry-countdown/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/expiry-countdown/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the number of days to **Days waited**, as a dimension.
4. Drag the number of cases to **Cases**, e.g. `CNTD(Return ID)`.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Days waited | How many days a case has been waiting, as a dimension: 0, 1, 2… Null = not waiting |
| Cases | The number of cases, e.g. `CNTD(Return ID)`. Without it, every row is a case |
| Detail | Optional. The ID of the case, so every dot is one case |

## Settings

| Tab | What you set |
|---|---|
| Days | The day of the expiry, the zones with their colors and names, the words for a day and a case |
| Chart | Line, lanes or both, dot size, numbers, zone names, average and longest wait, motion |
| Look | Font, text size, background, title, Info text (ⓘ), a line of text below, download button |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **Average and longest wait** are worked out from the lanes, each day weighted by its cases.
- **Zones:** a zone starts on its day. With 2 and 4: days 0 and 1 are on track, 2 and 3 to watch, 4 and 5 near the expiry.
- **Many cases:** when the dots don't fit, one stands for several, and a note says how many.
- **Business days** are counted in your data. The extension shows the number it gets.
- **Speed:** one row per day, or one per case with an ID on Detail. No timers.

## Credits

Data loading and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.0.3**: *Copy style code* works in windows that block the browser's clipboard.
- **1.0.2**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.0.1**: 1.50000 now reads 1.5: a number without a format of its own no longer shows every decimal of the database. A number format set in Tableau with up to two decimals is kept.
- **1.0.0**: First version.
