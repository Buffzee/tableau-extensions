# Insight Cards for Tableau

Text calculations as cards: an icon and a color for each insight, the key numbers highlighted, and a ring, bar or big number beside the text.

![Four insights about a shop as cards, each with its own icon, color and ring](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/insight-cards/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/insight-cards/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Write a calculated field per insight that returns one sentence, e.g. `STR(ROUND(100 * SUM([Online Orders]) / SUM([Orders]))) + "% of the orders are online."`
2. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
3. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
4. Drag the calculations to **Insights**.
5. **Format Extension → Insights**: icons, titles and colors.

![Drawing: where to click in Tableau](guide-images/add-in-tableau.svg)

## Shelves

| Shelf | What it does |
|---|---|
| Insights | Up to 10 text calculations, a card each. A dimension gives a card for each of its values (12 cards at most). |
| Numbers | Optional. Up to 10 measures for rings, bars and alerts, or to use as `{Name}` in a sentence written in the dialog |

## Settings

| Tab | What you set |
|---|---|
| Insights | Per insight: icon (100 to choose from), title, color, order, hide, visual, note (ⓘ), alert. Also sentences written in the dialog |
| Layout | Look (Soft, Clean, Vivid, Night), Cards / List / Spotlight, cards per row, icon style, corners, font, text size, and what to hide |
| Title | Title, a line under it, Info text (ⓘ), icon, color, background |
| Presets | Ready-made looks, and a style code to copy the whole setup to another sheet |

## How it works

- **Key numbers:** percentages, amounts (K, M, B, a currency, a comma), numbers of 100 or more, a number that opens the sentence, and both sides of "18 of 24". Names, dates and durations such as "Level 3", "2026" and "14 days" are left alone. `**two stars**` in the text choose by hand.
- **Automatic visual:** a percentage from 0 to 100 becomes a ring. "18 of 24" becomes a ring only when it opens the key numbers. A change ("grew 12%") and any other number are shown large.
- **Its value:** a measure alone, or out of another measure or a fixed number. A percentage measure is a share already.
- **Alerts** check a key number of the sentence, by its place (1st, 2nd…), or a measure. For a percentage, write the limit as 60, not 0.6.
- **Text size:** the largest with which every sentence fits, tried for each number of columns. At size 10 a sentence that is too long is cut, with the full text on hover.
- **Null or empty text:** no card.
- **Arabic and Hebrew** cards run from right to left.
- **Right-click → Copy insights as text** puts the sentences on the clipboard, for an email.
- **Speed:** one row of data, no charts and no timers. Seven cards redraw in about 30 ms in Chrome, only when the data, size or settings change.

## Credits

Data loading and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. Icons: [Lucide](https://lucide.dev), see [ICONS-LICENSE.txt](ICONS-LICENSE.txt). All pictures and sample data are made up.

## Version history

- **1.1.4**: Put the cards in order by dragging them, or type a position number. The arrows are gone.
- **1.1.3**: Copying the text and *Copy style code* work in windows that block the browser's clipboard.
- **1.1.2**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.1.1**: 1.50000 now reads 1.5: a number without a format of its own no longer shows every decimal of the database. A number format set in Tableau with up to two decimals is kept.
- **1.1.0**: *Color of the ⓘ* and *Filled ⓘ* (next to Info text); the ⓘ is darker by default.
- **1.0.0**: First version.
