# Filter Bar for Tableau

A modern bar in place of Tableau's filter boxes. It steers the ordinary filters that are already on the sheets of a dashboard: lists become buttons, dates and numbers a slider.

![A bar with the filters of a shop dashboard; the ones in use stand out in color](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/filter-bar/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/filter-bar/dev/preview.html)**

## Quick start

A **dashboard** extension, for Tableau 2022.2 or later.

1. On a worksheet, put the field on Filters. Right-click it → **Apply to Worksheets → Selected Worksheets**, and tick the sheets it should reach.
2. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
3. On the dashboard, drag **Extension** from Objects → **Access Local Extensions**, and pick the file.
4. Press **Choose filters** in the bar.

## Settings

| Tab | What you set |
|---|---|
| Filters | Which filters, their order and names, one value at a time, keep under "+ More", and which separate filters on the same field to change too |
| Look | Boxes, Soft or Line, filters that open below the button or inside the bar, colors, corners, Apply button or at every click, title, "Clear all", Info text (ⓘ), font, text size, background |
| Presets | A style code to copy the setup to another dashboard |

## How it works

- **Reach:** the bar never creates or widens a filter. It reaches the sheets ticked in Tableau, and shows that list in its settings.
- **Calls to Tableau:** when the dashboard opens, it reads the filters of one or two sheets, plus the first and last value of each slider. The values of a list are asked for when it is first opened. A change is one call per filter: Tableau passes it to the linked sheets. The first time, the bar checks one of those sheets, and if it did not follow, each sheet gets its own call.
- **Drop-down lists:** an extension cannot draw outside its own frame, so the bar makes its frame taller while a list is open and puts it back when it closes. Tableau allows this for a floating object only. Tiled, without room below, or when Tableau refuses, the filter opens inside the bar.
- **Permission:** none for full data. It reads the values of the chosen filters, never the rows of the sheets.
- **Filters it can show:** lists, and ranges of dates or numbers. Not relative dates and hierarchies.
- **Parameters:** with a list of values, or free text. A click on a value, or Enter, sends it. *Clear all* puts a list parameter back to the value you choose, and empties a text parameter.
- **Limit of Tableau:** dashboard extensions are blank in PDF and image exports.

## Credits

The shared code comes from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.2.1**: A name straight from the database is written as people write it: order_date shows as Order Date. A label you typed, and a name with capitals, stay as they are.
- **1.2.0**: Parameters in the bar: a list parameter as a drop-down, a text parameter as a box to type in (Filters → Parameters of the workbook).
- **1.1.3**: In a low bar (under about 75 px), a drop-down shows all its values and the slider of a date.
- **1.1.2**: Put the filters in order by dragging them, or type a position number. The arrows are gone.
- **1.1.1**: *Copy style code* works in windows that block the browser's clipboard.
- **1.1.0**: A filter opens as a drop-down below its button (Look → Open a filter; *Inside the bar* is still there). Inside the bar, a list uses the whole width before it scrolls. Color of the ⓘ.
- **1.0.0**: First version.
