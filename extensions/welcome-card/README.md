# Welcome Card for Tableau

A greeting for the top of a dashboard: the name and initials of the person who opened it, the last day in the data, and the last refresh, green on time and amber when late.

![Two cards: a green refresh of today, and the same card in amber, refreshed 2 days ago.](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/welcome-card/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/welcome-card/dev/preview.html)**

## Shelves

| Shelf | What it does |
|---|---|
| Name | `FULLNAME()` |
| Data until | The last day in the data, such as `STR(MAX([Order Date]))` |
| Last refresh | When the data was read, such as `STR(MAX([refreshed_at]))`, a column of the query |
| User | Optional, to find a person of the People list: `USERNAME()` |

## How it works

- **Name:** Tableau gives an extension no user name, so it comes from a calculation. It is shown and forgotten: never stored, logged or sent.
- **Times** are read as the clock on the wall shows them, without moving them to another time zone.
- **People** (optional): a photo, a title and a better name per person. Photos are made small in the browser. The list is kept in the settings of the sheet, inside the workbook, and can be copied to another sheet.
- **Speed:** one row is read. Every 5 minutes the words are written again, so that Today becomes Yesterday on a dashboard that stays open. No data is read for that, and no network call is made.

## Credits

Data loading and the shared code come from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.0.0**: First version.
