# Limit Watch for Tableau

Did anyone pass a limit, and was every day checked? A verdict in one line, three floors that work as buttons, a calendar of the checked days, and a list that says why it is empty.

![Three floors, one above the other: above the maximum, above the cap only and no breach](guide-images/floors.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/limit-watch/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/limit-watch/dev/preview.html)**

## Quick start

Needs Tableau 2024.2 or later.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. In a worksheet: Marks card → mark type → **Viz Extensions → Add Extension → Access Local Viz Extensions**, and pick the file.
3. Drag the day (exact date) to **Day**, the name of the limit to **Limit Passed**, the numbers of the day to **Checked**, the columns of a case to **Details**.
4. Create a text parameter named `Limit View`.
5. Duplicate the sheet and choose another view on each copy.

## Shelves

| Shelf | What it does |
|---|---|
| Day | The checked day. Every checked day needs a row, also when nothing was found |
| Limit Passed | `Maximum` or `Cap` in the row of a case, empty in the row of the day, `Allowed` for a customer whom a higher limit allowed it, `To be checked` for a case that is not sure yet, `Not checked` for a part of the day that the check left out |
| Checked | Up to 4 measures of the day, e.g. payments and their amount |
| Details | Up to 20 columns of a case: time, IDs, amounts, both limits |

## Settings

| Tab | What you set |
|---|---|
| View | Verdict, floors, calendar or details, with its options; the parameters that connect the sheets, for the choice, the period and the search |
| Words | Who and what is counted, names and examples of the floors, names of the limits |
| Columns | Measures of the day, columns of the list (name, kind, order, hidden), which column is the total and which are the limits |
| Look | Font, text size, corners, colors, background, title, Info text (ⓘ) |
| Presets | Ready-made looks, and a style code to copy the setup to another sheet |

## How it works

- **Nothing found is an answer.** The list says it only when the days were really checked. A missing day is named, and the verdict turns amber.
- **A choice is a parameter:** `Maximum`, `Cap`, `No breach`, or with a day: `Cap | 2027-01-16`. The sheets listen to it and do not read their data again.
- **The period is a parameter too** (Last 30 days, This month, All days). The rows are on the sheet already, so nothing is read again, and new days can't fall outside a fixed range.
- **A row opens its whole day** when the data has the other transactions of that customer: rows with a customer and an empty Limit Passed. They never count as cases or days.
- **The age of a customer or an account** is a number of days on Details. An optional mark shows who is new.
- **Reasons and the own counter:** the list can show what the company itself had counted, a few words and one sentence that explain a case.
- **An opened row tells what happened, with the times:** what was spent before a limit started, when it started, what came after, and the total. Between the payments, one line marks the new limit. The story starts with the limit at the start of the day.
- **One row for a customer on a day,** at the payment that passed the limit. The later ones are in the open row, marked as already above. A setting brings back one row per case.
- **To be checked:** rows that are above a limit only because of an amount that is not sure. They never count. A tick (**Cases to be checked**, off at the start) gives them a line and a list of their own. A list of reasons can do the same for data without such rows.
- **Short names:** a column Type beside a long code (`*_ATM_* = ATM`).
- **Our count / own count:** a switch above the list shows the same rows with the total of the company's own counter instead of ours. It has names of your own, a ? that shows both numbers as bars, and it can be fixed to one count.
- **A ? beside each column title** explains the column. Its text is a setting of the column.
- **Days that can still change** are striped when data arrives late.
- **A guide** opens in a window from a button in the verdict. Its texts are a setting, in one language or two. `sample-guide.js` is a pattern.
- **What is not checked:** rows with `Not checked` in Limit Passed and the name of the group in Reason split a whole day into checked, not checked yet and nothing to check. A link under the amount opens that page of the guide. These rows never count as checked. Rows that also name a customer open as a list behind **Who are they?**
- **A part that is late:** when the name of a `Not checked` group ends in `not checked yet` (`Premium customers: not checked yet`), the verdict names the days, the calendar marks them with a **!**, and the day tooltip says it. It is hidden when the viewer chose another group.
- **Check it yourself** (the view Check) is a button for reviewers. Its window takes a case of the list, with its values to copy, and shows a query for each number of the row, filled in or with empty places. The queries are a setting and stay in your workbook. The extension runs nothing. `sample-guide.js` holds a sample.
- **A customer with two limits** (one for transfers, one for bills): `Maximum: Transfer limit` in the detail column Limit passed names the limit, and the name alone stands on the other payments of that day. Each limit then has a day and a running total of its own. Words in brackets, `Maximum (Level 3, since 2027-01-10 06:05)`, stand under the amount of the limit. When that limit started during the day, or is lower than an older one that is still on record, the opened row says when each of them came, between the payments of the day.
- **A block on the account** gets a mark in the list when it was there before the case.
- **Late days** are reported when the last checked day is more than two days ago and no filter on Day ends earlier.
- **Each bar has its own scale,** with the upper limit always at the same place, so rows with different limits can be compared.
- **The CSV file** is made in the browser from the rows on the sheet.

## Files

`model.js` turns rows into days and cases, `views.js` writes the HTML of the five views, `limit-watch.js` handles settings, parameters and clicks, `guide-window.*` is the window of the guide, `check-window.*` the window with the queries.
