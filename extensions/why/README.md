# Why? for Tableau

A number went up or down: is it still moving, and what is behind it? **Why?** answers on one page, with the data of today and the filters of the dashboard. The calculation is one click further. In English and Arabic.

![A window that explains why orders went down](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/why/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/why/dev/preview.html)**

## Quick start

A **dashboard** extension. It works alone, and together with the **Why?** button of the [KPI Card](../kpi-card/).

1. Create the parameter `Why Request` and three calculations, and build one small sheet. The [guide](https://buffzee.github.io/tableau-extensions/extensions/why/guide.html#data) has them ready to copy.
2. On the dashboard, drag **Extension** from Objects (Floating) → **Access Local Extensions**, and pick `Why.trex`.
3. Right-click the button → **Format Extension → Paste style code** to bring in your own numbers and groups.
4. On the KPI Card: **Format Extension → Look → Why? button**.

## Settings

| Tab | What you set |
|---|---|
| Data | The data sheet, the parameter, the sheet with the days, the style code with your numbers and groups, size and languages of the window |
| Button | Its text, the text on hover, only the icon, hide the button, style, colors, font, text size |

## How it works

- **The request travels through a text parameter**: `card | from | to | from before | to before | d or t | number on the card | stamp | the days of the card`. An extension cannot open the data of another sheet, so the card and this extension talk that way.
- **Steady or moving:** the last 7 days against the 7 before (5%), and the first week against the last over up to 8 weeks (8%, with at least 40% of it in the later half). See `shared/why-verdict.js`.
- **The data sheet is empty until somebody asks.** Its calculations compare the date with the request. When the answer is there, the parameter is emptied and the rows go away again.
- **What the shares mean:** every group is compared with itself; its difference, divided by the whole difference, is its share. When some groups move the other way, the others add up to more than 100%.
- **"Is it only because the group is big?"** draws a line where each group would be if all of them had changed at the same rate.
- **Which split comes first:** the first one in your list, unless another one says clearly more.
- **A rate** (top ÷ bottom) is explained with its cases, and it says when the difference is small enough to come from chance (two shares, 95%).
- **It shows where a change is, not why it happened**, and it does not call it good or bad.
- **Not for distinct counts:** a customer who asks twice would be counted in two groups.
- **Permission:** none for full data. It reads the summary of one sheet.
- **Limit of Tableau:** dashboard extensions are blank in PDF and image exports.

`sample.js` describes every setting of a guide.

## Credits

The shared code comes from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.3.0**: Every word on the page comes from the numbers: the notes, the headlines written by hand and the questions are gone, and one line says where the change is. A drop that is over is no longer called a slow slide.
- **1.2.0**: The button can be hidden, while Why? on the cards keeps working.
- **1.1.0**: One page with a headline, two answers (against last month, and still moving or steady now) and the days as a chart; a slow slide is found too; an estimate for the month while the number is steady; a headline and a note from the team; the calculation behind Details.
- **1.0.2**: The page that asks which number shows the total of the card first, and the daily average below it.
- **1.0.1**: The window opens with the short answer, and says in plain words why days are compared.
- **1.0.0**: First version.
