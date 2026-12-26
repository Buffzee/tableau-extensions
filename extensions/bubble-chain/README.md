# Bubble Chain for Tableau

What is left after every step, as bubbles that get smaller, joined by arrows with the share that went on. Small facts stand under them.

![31.4K visitors, 11.2K carts and 8.1K orders as bubbles, with 36 and 72 percent on the arrows and three facts below.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/bubble-chain/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/bubble-chain/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the measures to **Steps**, in their order.
4. Drag up to four measures to **Facts** (optional).

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Steps | Two to six measures in their order |
| Facts | Optional. Up to four small facts |

## Settings

| Tab | What you set |
|---|---|
| Bubbles | Name, color and texts of each step, words on the arrows, facts |
| Words | Title, Info text (ⓘ), the sentence under the chart, small lines, legend, where the ⓘ and ⬇ stand |
| Look | Font, text size, background, motion, download button |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **Every step must be a part of the one before**, otherwise the share on the arrow means nothing.
- **Hover** shows what the picture leaves out, and every field on Tooltip or Detail. Counts and sums are added up over a mark; an average or a median is shown only for a single row, because it cannot be added up.
- **Click** a part to select its rows, for a filter action. Escape clears it.
- **Speed:** Tableau sends grouped rows only. No timers, no network calls.

## Credits

Data loading and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.0.3**: Clearer names on hover: a distinct count of an id is named after what it counts (Customers, not customer id), and a median or an average says so.
- **1.0.2**: *Copy style code* works in windows that block the browser's clipboard.
- **1.0.1**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.0.0**: First version.
