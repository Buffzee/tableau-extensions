# Take Care for Tableau

Many requests wait for an answer, and a count shows every one of them as "1". **Take Care** picks out the valuable customers among them, says how many days each one has left, and opens the list with a click. In English and Arabic.

![A card that says that four valuable customers are waiting, and the list that it opens](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/take-care/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/take-care/dev/preview.html)**

## Quick start

A **dashboard** extension.

1. Build one small sheet with a row for every request that waits. The [guide](https://buffzee.github.io/tableau-extensions/extensions/take-care/guide.html#data) lists the fields.
2. On the dashboard, drag **Extension** from Objects → **Access Local Extensions**, and pick `TakeCare.trex`.
3. Right-click the card → **Format Extension → Data → Paste style code** to bring in your own fields and words.
4. **Format Extension → Rule**: from which number each sign counts.

## Settings

| Tab | What you set |
|---|---|
| Data | The data sheet, the style code with your fields and words, size and languages of the window, the explaining pages, the copy and Excel buttons |
| Send | The message buttons (button text, who gets it, Slack team ID and Member ID or Slack link, first line, the lines for each request), the link added to the message, whether the numbers of the signs go with it |
| Rule | The number from which each sign is on, whether it is enough on its own, how many of the others are needed, how long a request lives |
| Card | Title, info text on hover, the line with the two groups, the dots, the label, the second half and its title, style, color, font, text size |

## How it works

- **The rule:** a customer is on the list when one sign that is enough on its own is on, or when enough of the other signs are on. The two groups stay apart, on the card and in the list, because they are valuable for different reasons.
- **The order:** in each group, the request that ends first is on top.
- **The days left follow the clock,** not the last refresh. A request that ended since the refresh leaves the list, and the window says so.
- **A second list, if you want it:** requests that ran out of time without an end result. Name the field of that day in the style code and the card gets a second half, **Go back to them**. Each half opens its own list.
- **Message someone:** add buttons under Format Extension → Send, one for each person; their text and message are yours to change. It copies a short message about the ticked requests and opens Slack; the reader pastes and sends it. The page sends nothing itself, and the numbers of the signs stay out of the message unless you turn them on.
- **Facts about the customer,** such as a city or the first order, can be shown in the details. They are part of the exported list, never of the rule.
- **The list goes further** with **Copy this list** or **Download Excel**.
- **A new customer without history** has empty signs. That is not the same as zero, and the sentence says so.
- **It means "look here first", not "say yes".** The third page of the window says what the list does not know.
- **Leave out what must not decide,** such as age, gender or nationality.
- **Permission:** none for full data. It reads the summary of one sheet.
- **Limit of Tableau:** dashboard extensions are blank in PDF and image exports.

`sample.js` describes every setting of a guide.

## Credits

The shared code comes from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. All pictures and sample data are made up.

## Version history

- **1.3.1**: Slack team ID and each person's Member ID in **Format → Send** build the link that opens the chat itself.
- **1.3.0**: Message buttons: a ready message about one or more requests, copied, and Slack opened for the person.
- **1.2.0**: A second list of requests that ran out of time, as the second half of the card and a third tab of the window.
- **1.1.0**: Facts about the customer in the details and in the exported list. The list can be saved as an Excel file.
- **1.0.1**: A pasted style code works at once, also with other text around it. A code can be opened from a file. The card says when its style code is still missing.
- **1.0.0**: First version.
