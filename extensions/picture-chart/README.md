# Picture Chart for Tableau

One measure over a few groups, drawn as a picture that fits it: a hundred people, stacks of coins, steps, tiles, two sides or divided rows.

![The five pictures side by side: people, coins, steps, tiles and two sides.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/picture-chart/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/picture-chart/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the groups to **Group**.
4. For two sides, or a hundred per group: drag a field to **Split**.
5. Drag the number to **Value**.
6. Drag other measures to **Numbers** (optional).

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Group | The groups |
| Split | Optional. Two values for two sides, or the parts of every hundred people |
| Value | The number of every group |
| Numbers | Optional. Up to 10 measures for the line and the box on hover |

## Settings

| Tab | What you set |
|---|---|
| Picture | The picture, how the number is written, order, coins, the line of each group |
| Groups | Color, name and order of the groups and of the two sides |
| Words | Title, Info text (ⓘ), the sentence under the chart, small lines, legend, where the ⓘ and ⬇ stand |
| Look | Font, text size, background, motion, download button |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **100 people:** shares are rounded so that they add up to 100, and no group disappears.
- **Hover** shows what the picture leaves out, and every field on Tooltip or Detail. Counts and sums are added up over a mark; an average or a median is shown only for a single row, because it cannot be added up.
- **Click** a part to select its rows, for a filter action. Escape clears it.
- **Speed:** Tableau sends grouped rows only. No timers, no network calls.

## Credits

Data loading and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.5.0**: Steps: a small round flag under each column that is a country (Format Extension > Picture > Steps). Off at the start. The flags come with the extension, from [flag-icons](https://github.com/lipis/flag-icons) (MIT).
- **1.4.0**: A new look, **rows**: full bars, divided by the field on Split, so that groups of very different size can be compared. One group alone is drawn large, with the numbers under the bar. Steps: a small line under each name, `{share}` under the number, and a group that is only written in the corner.
- **1.3.0**: The word under the number of a step can hold `{value}`, the full number: a share and its count, one under the other. Coins and steps: the comparison with the other groups on hover can be switched off, and a difference that rounds to 0 is called the same. A measure with its own words shows on hover even when it is in the line per group.
- **1.2.1**: Put the names in order by dragging them, or type a position number. The arrows are gone. Clearer names on hover: a distinct count of an id is named after what it counts (Customers, not customer id), and a median or an average says so.
- **1.2.0**: 100 people with a field on Split says more by itself: a line above every hundred ("9 of 100 are within it"), what each part means and real counts on hover, and your own words for the numbers on hover.
- **1.1.2**: *Copy style code* works in windows that block the browser's clipboard.
- **1.1.1**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.1.0**: 100 people with a field on Split: a hundred for every group.
- **1.0.0**: First version.
