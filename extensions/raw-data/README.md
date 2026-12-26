# Raw Data Export for Tableau

A small download button on every card and chart. One click gives the rows behind that number as an Excel or CSV file, for the same period and the same filters.

![Cards with a download button each, and the export button with a finished file](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/raw-data/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/raw-data/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later, and the permission **Download Full Data** for viewers.

1. Create a string parameter `Download Request`. Give it the value `All Rows` while you build the sheet, and empty it at the end.
2. Create `Download Key` = `[Download Request]`, and `Download Rows`:

```
CASE SPLIT([Download Request], '|', 1)
WHEN 'All Rows' THEN TRUE
WHEN 'Orders' THEN TRUE
WHEN 'Returned' THEN [Status] = 'Returned'
WHEN 'Express' THEN [Express]
ELSE FALSE END
AND (IFNULL(SPLIT([Download Request], '|', 2), '') = ''
  OR DATE([Order Date]) >= DATE(SPLIT([Download Request], '|', 2)))
AND (IFNULL(SPLIT([Download Request], '|', 3), '') = ''
  OR DATE([Order Date]) <= DATE(SPLIT([Download Request], '|', 3)))
```

   More than 1,000,000 rows without a filter? Tick **Format Extension → File → Give all rows in several files**, make the calculation `File Number`, and add a last line to `Download Rows`. It is used only when the rows do not fit in one file:

```
File Number:  FIND('0123456789abcdef', LOWER(RIGHT([Order ID], 1)))

AND (IFNULL(SPLIT([Download Request], '|', 7), '') = ''
  OR [File Number] % INT(SPLIT([Download Request], '|', 7)) = INT(SPLIT([Download Request], '|', 6)) - 1)
```

   Take an ID whose last characters are spread evenly, so that the files are about equally large. For a number: `[Order Number]` instead of `FIND(…)`.

3. New sheet with Raw Data Export: `Download Key` on **Request**, a count of the rows on **Counts**, `Download Rows` = True on Filters.
4. Put the sheet on the dashboard, visible, with the same filters as the cards.
5. In KPI Card, Month Compare Plus, Bar List Plus or Daily Pulse: **Format Extension → Look → Download button**.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Request | `Download Key`. It tells the extension which request the rows on the sheet belong to |
| Counts | A count of the rows, to compare with the file. Up to 4 others, such as the number of customers |

## Settings

| Tab | What you set |
|---|---|
| Columns | Which columns, their names in the file and their order |
| File | The parameter, Excel or CSV, a word in front of the file name, the About sheet |
| Button | Show it or not, its text and set, style, corners, color, font |

## How it works

- **Request:** `set|first day|last day|stamp|number`, and `|file|files` when the rows come in several files. The stamp makes every click new; the number is what the card shows. The extension empties the parameter when it is done.
- **Right rows:** it reads only after the sheet has answered with the same request, and drops the file if the parameter changed on the way. Then it compares the rows with Counts and with the number on the card, and says so when they differ.
- **Nothing to load:** without a request the filter lets no row through. The other extensions ignore this parameter.
- **Size:** 10,000 rows a page, 1,000,000 at most (a limit of Tableau). More rows than that: no file, a request for a filter. Excel up to 300,000 rows, then CSV.
- **Private:** the file is built in the browser. The code makes no network calls.

## Credits

Written for this repository. It uses the menu and the Tableau library from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam.

## Version history

- **1.3.0**: **All rows, in several files.** Tableau gives an extension 1,000,000 rows at most. A download with more rows can now come in 2, 4, 8 or 16 CSV files, one after the other (needs a line in `Download Rows`). Without it there is no file, and the button asks for a filter first. Before, such a file held the first 1,000,000 rows and a warning.
- **1.2.0**: Put the columns in order by dragging them, or type a position number. The arrows are gone.
- **1.1.1**: Decimal columns of some databases (Postgres `numeric`) can arrive as text and then came out as empty cells: now they are numbers in the file.
- **1.1.0**: **Columns that prove the number**. For each card you list the columns a reader needs to check it. They come first in the file, and the About sheet says how the number is made. Setups made before keep working.
- **1.0.0**: first version.
