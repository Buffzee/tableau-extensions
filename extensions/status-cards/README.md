# Status Cards for Tableau

The statuses of a process as cards that tell the story: the number, who decided what, the share, a summary with a ring, and a list of the rest with an explanation each.

![Returns of a shop: a panel with those waiting, cards for accepted and refused returns, and a summary with a ring.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/status-cards/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/status-cards/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the field with the statuses to **Status**.
4. Drag the number of cases to **Cases**, and other measures to **Numbers** (optional).

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Status | The field with the statuses or groups |
| Cases | The number of cases, e.g. `CNTD(Order ID)` |
| Numbers | Optional. Up to 10 measures for texts, averages, rings and parts |

## Settings

| Tab | What you set |
|---|---|
| Cards | Add, order and remove cards. Per card: statuses, title, color, width, lines of text, who decided what, share as a bar or a ring, the number in parts, boxes, summary numbers, explanations |
| Statuses | What counts as 100%, another name and color per status, statuses that stand on another sheet |
| Look | Font, text size, corners, where the color shows, title, Info text (ⓘ), background, download buttons |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **Colors** come from the words: approved and accepted are green, pending and waiting amber, rejected and refused red. Pick your own in the dialog.
- **Not in the data yet:** a dashed card with n/a. Boxes without a status show a dash. Nothing is made up.
- **Numbers:** a measure with the same value for every status is used as it is. Different values are added up over the statuses of the card, so an average belongs in a `FIXED` calculation.
- **The check of a list** counts the statuses that are in no card, no line and not marked as shown on another sheet.
- **Click** a card to select its cases, for a filter action.
- **Speed:** one row per status. No charts, no timers.

## Credits

Data loading and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.0.4**: Put the cards in order by dragging them, or type a position number. The arrows are gone.
- **1.0.3**: *Copy style code* works in windows that block the browser's clipboard.
- **1.0.2**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.0.1**: 1.50000 now reads 1.5: a number without a format of its own no longer shows every decimal of the database. The unit beside a summary number is smaller. A number format set in Tableau with up to two decimals is kept.
- **1.0.0**: First version.
