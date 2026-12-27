# Rich Table for Tableau

A table that explains itself: badges, colored labels, steps joined by arrows, rings and bars. It is also a light list for large data, with a search that Tableau answers.

![Four delivery services as a table, with a badge, the steps of each service, the share of the orders as a ring and the on-time rate as a bar.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/rich-table/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/rich-table/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the fields to **Columns**, from left to right. Dimensions and measures both work.
4. If two rows can look the same, drag their ID to **Detail**, so they stay two rows.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Columns | Up to 30 fields, dimensions and measures, from left to right |

## Settings

| Tab | What you set |
|---|---|
| Columns | Per column: name, look, hide, order, width, align, number format, unit, limits for green / amber / red, share of the total as a ring |
| Colors | Per member: color, another name, the letter in the badge |
| Table | Order of the rows, font, text size, row height, header, lines, title, Info text (ⓘ), background |
| Long lists | Search box and its parameter, number of rows, Top N, download button |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **Automatic looks:** the first text column of a short table gets badges, a status gets colored text, IDs get fixed-width letters, text with `>` or `|` becomes steps, and percentages become bars in a short table.
- **Search:** with a text parameter of the chosen name, the search text is written into it and Tableau filters. Without it, the search looks through the rows that are here.
- **Row height** follows the sheet: a short table fills it, a long one scrolls.
- **Speed:** only the visible rows are drawn. 10,000 rows sort in about 40 ms in Chrome. The time to load is Tableau's, so keep a Top N filter on large data.
- **Arabic and Hebrew** text runs from right to left.

## Credits

Data loading and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.0.8**: Copy one value: a copy button on the codes of the row under the mouse (Table → Copy button on codes), and *Copy only this …* in the right-click menu of every cell.
- **1.0.7**: Your own text for when the filters leave no rows (Long lists → How many rows).
- **1.0.6**: The number of rows in your own words, with a measure in it: *Latest 100 of 12,480 orders* (Long lists → How many rows).
- **1.0.5**: Without a title, the search box and the count, the info icon and the download button share one row on the right.
- **1.0.4**: Put the columns in order by dragging them, or type a position number. The arrows are gone.
- **1.0.3**: Copying rows and *Copy style code* work in windows that block the browser's clipboard.
- **1.0.2**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.0.1**: 1.50000 now reads 1.5: a number without a format of its own no longer shows every decimal of the database. Amounts get two decimals, whole numbers none. A number format set in Tableau with up to two decimals is kept.
- **1.0.0**: First version.
