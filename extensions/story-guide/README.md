# Story Guide for Tableau

A button that tells newcomers the story behind a dashboard: moving pictures, a tour of the screen and a word list, in English and Arabic.

![The first chapter: a customer in front of a gate whose height bar is the daily limit](guide-images/hero.png)

**[Download the .trex](https://buffzee.github.io/tableau-extensions/)** · **[How to use, with pictures](https://buffzee.github.io/tableau-extensions/extensions/story-guide/guide.html)** · **[Try it in the browser](https://buffzee.github.io/tableau-extensions/extensions/story-guide/dev/preview.html)**

## Quick start

A **dashboard** extension.

1. Open the [home page](https://buffzee.github.io/tableau-extensions/) and press **Download .trex**.
2. On the dashboard, drag **Extension** from Objects (Floating) → **Access Local Extensions**, and pick the file.
3. Right-click the button → **Format Extension → Presets → Paste style code** to bring in your own story.

## Settings

| Tab | What you set |
|---|---|
| Story | Name of the main character, languages and the one it opens in, chapters, the sheet with the numbers of the story, the name in the welcome, size of the window |
| Words | Every text of every chapter, in each language |
| Button | Its text, only the icon, pulse, style, colors, font, text size |
| Presets | A style code that holds the whole story and the look |

## How it works

- **The story is not in this folder.** `sample.js` is a made-up one. A real story arrives as a style code and is saved in the workbook. `sample.js` also describes what a story is made of.
- **Chapters:** a welcome of about 3 seconds, then the limit, opening it, the request, the levels, the checks, the approval, the ending, the reason for a dashboard, the tour, the words. The tour draws a small copy of the dashboard from a list of tiles, so another screen only needs another list.
- **Every picture is a function of time** (`scenes.js`), so playing, pausing, going back and "no motion" use the same code. In a right-to-left language the picture is mirrored and its words are turned back.
- **Live numbers:** when the story opens, one chosen sheet is read once (`numbers.js`): a date and a number for every day. `{total}`, `{part}`, `{in10}`, `{from}` and `{to}` in the words become the result. If that fails or takes over 4 seconds, the numbers written in the story are used, with their own dates.
- **Welcome by name:** the Extensions API has no user name, so it is read from a field with `FULLNAME()` (`viewer.js`), by default on the same sheet as the numbers. It travels only from the button to the story window: it is never stored, logged or sent. An account name is made readable where possible; without a usable name the story says "Welcome!".
- **Permission:** none for full data. It reads the summary data of the chosen sheet, or of two if the name has its own, and nothing else.
- **Limit of Tableau:** dashboard extensions are blank in PDF and image exports.

## Credits

The shared code comes from [tableau-extensions](https://github.com/munshi4533/tableau-extensions) by Munshi Muntasir Islam. Arabic font: [Almarai](https://github.com/google/fonts/tree/main/ofl/almarai) (SIL Open Font License, `shared/fonts/OFL-Almarai.txt`). All pictures and sample data are made up.

## Version history

- **1.2.0**: The story opens with a short welcome, with the full name of the viewer if a sheet has it.
- **1.1.2**: *Copy style code* works in windows that block the browser's clipboard.
- **1.1.1**: Reads the decimal numbers of some databases (Postgres `numeric`) also when Tableau sends them as text. Before, those counted as empty.
- **1.1.0**: Numbers that follow a sheet of the dashboard, with their date in the picture. The two approvers can wear a thobe and a bisht (`chiefs: 'bisht'`).
- **1.0.0**: First version.
