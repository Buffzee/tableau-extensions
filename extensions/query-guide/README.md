# Query Guide for Tableau

A button for reviewers: click a card on a small picture of the dashboard and see what it means, how it is calculated, the fields it reads and a short query to check it.

![A small picture of a dashboard: every part opens its own query](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/query-guide/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/query-guide/dev/preview.html)**

## Quick start

A **dashboard** extension.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. On the dashboard, drag **Extension** from Objects (Floating) → **Access Local Extensions**, and pick the file.
3. Right-click the button → **Format Extension → Paste style code** to bring in your own guide.

## Settings

| Tab | What you set |
|---|---|
| Guide | The style code that holds the whole guide, size of the window |
| Button | Its text, the text on hover, only the icon, style, colors, font, text size |

## How it works

- **The guide is not in this folder.** `sample.js` is about a made-up shop. A real guide arrives as a style code and is saved in the workbook. `sample.js` also describes what a guide is made of.
- **Pictures** are drawn from a few numbers (`pictures.js`): a KPI, a split bar, notes, a table, bars, a donut, lines. The numbers can be written in the guide, or come live from the dashboard.
- **Live numbers** (`live.js`): a card of the guide can name the sheet that has its number. When somebody opens the guide, the small summary tables of those sheets are read once, one after the other, for 8 seconds at most. A sheet or field that is not found, or could be read in two ways, gives a picture without a number, never a guess.
- **Two queries for a number:** a simple one (one `SELECT`, to paste and run) and the full one, with the steps the dashboard takes. Both run by themselves, and **Copy query** copies exactly what is shown. A date field can replace `CURRENT_DATE`, and `{PERIOD}` follows a list of periods.
- **Every text of a guide is shown as text**, never as HTML.
- **Ticks:** "Mark as checked" is kept in that reviewer's browser only.
- **Permission:** none for full data. It reads only the summary data of the sheets a guide names, on a click, and runs no query.
- **Who sees it:** everybody who can open the dashboard can open the guide, with its table and field names.
- **Limit of Tableau:** dashboard extensions are blank in PDF and image exports.

## Credits

The shared code comes from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.2.1**: The sheets are read one after the other. Tableau keeps one summary table per extension, so reading them together gave every card the table of the last sheet. When a number cannot be read, the guide says why under the picture.
- **1.2.0**: Live numbers in the pictures, read from the sheets of the dashboard when the guide opens. A picture without numbers shows its shape only.
- **1.1.2**: *Copy style code* works in windows that block the browser's clipboard.
- **1.1.1**: Copying works where the browser refuses its clipboard or does not answer. The query stays selected, and **Save as file** gives it as a `.sql` file.
- **1.1.0**: A simple query next to the full one. The full query is always shown whole.
- **1.0.0**: First version.
