<div align="center">

<img src="src/shared/icon.png" width="96" alt="">

# WatchPatch

**Adds a time estimate to any progress bar on your screen.**<br>
Tells you when the task finishes, gets stuck, or its bar vanishes. On your PC and on your phone.

[![Build](https://github.com/awuu/watchpatch/actions/workflows/build.yml/badge.svg)](https://github.com/awuu/watchpatch/actions/workflows/build.yml)
[![Release](https://img.shields.io/github/v/release/awuu/watchpatch?color=0A84FF)](https://github.com/awuu/watchpatch/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-30D158)](LICENSE)

**English** · [Polski](docs/README.pl.md) · [中文](docs/README.zh.md) · [Русский](docs/README.ru.md)

[**Download for Windows**](https://github.com/awuu/watchpatch/releases/latest/download/WatchPatch-Setup.exe) · [How to use it](#how-to-use-it) · [On your phone](#on-your-phone) · [How it reads a bar](#how-it-reads-a-bar) · [Accuracy](#accuracy) · [Privacy](#privacy)

<img src="docs/demo.gif" width="704" alt="A box is dragged around a progress bar. A small pill appears next to it, shows the time left, and turns green at 100%.">

<sub>Recorded from the real app, played at double speed.</sub>

</div>

Some installers, exports and copy windows show a bar but no time. You end up checking on them every few minutes, and a frozen one looks just like a slow one.

WatchPatch looks at the bar itself, so it needs no plugin and no support from the other program.

## How to use it

<table>
<tr>
<td width="50%"><img src="docs/select.png" alt="The screen is dimmed and a box surrounds the progress bar"></td>
<td width="50%"><img src="docs/watching-light.png" alt="A pill below the bar shows the time left"></td>
</tr>
<tr>
<td><b>1. Press <kbd>Win</kbd> + <kbd>Alt</kbd> + <kbd>P</kbd> and drag a box around the bar</b><br>Include the whole bar, with its end. <kbd>Esc</kbd> cancels.</td>
<td><b>2. Carry on with something else</b><br>The pill stays on top. Drag it anywhere. The frame around the bar fills up as the task moves on.</td>
</tr>
</table>

Any colour works, light or dark. Stripes, gradients and moving shine are fine too.

<img src="docs/watching-dark.png" width="640" alt="The same pill over a dark window">

No mouse? Arrow keys move the box, <kbd>Shift</kbd> + arrows resize it, <kbd>Enter</kbd> confirms.

## It says what is going on

<img src="docs/states-en.png" alt="The pill in eight states: reading, about 4 minutes, done, stuck, vanished, endless, not found, about 1 hour 30 minutes">

- **Finished, stuck and lost are different things.** If a bar disappears at 97%, you read “Bar vanished at 97%”, not “Done”.
- **Stuck depends on the task.** A pause has to be much longer than the usual pauses of this bar.
- **It doesn’t guess.** When the reading isn’t certain, there is no percentage. Endless bars are called endless.
- **Honest rounding.** “About 4 min”, never “3 min 52 s”.

You get one Windows notification when a task finishes, gets stuck or vanishes.

## On your phone

Installing a game and want to leave the room? Turn on **Phone panel** and scan the code. The phone needs no app, only the same Wi-Fi.

<table>
<tr>
<td width="60%"><img src="docs/phone.png" alt="Two phones: one shows a percentage, the time left and a live picture of the bar, the other says the task is done"></td>
<td width="40%"><img src="docs/home-phone.png" alt="The WatchPatch window with a QR code to scan"></td>
</tr>
<tr>
<td><b>The percentage, the time left and the bar itself</b><br>The picture is the area you selected, refreshed while the task runs.</td>
<td><b>One code to scan</b><br>If Windows asks about the firewall, allow access on private networks.</td>
</tr>
</table>

The panel is off until you turn it on, and it only shows things: nothing on your PC can be controlled from it. Every time you turn it on, it gets a new secret link and the old one stops working.

## Make it yours

<table>
<tr>
<td width="33%"><img src="docs/welcome.png" alt="First start: a choice of English, Polish, Chinese and Russian"></td>
<td width="33%"><img src="docs/home-light.png" alt="Settings in light mode"></td>
<td width="33%"><img src="docs/home-dark.png" alt="Settings in dark mode"></td>
</tr>
<tr>
<td><b>Four languages</b><br>English, Polish, Chinese and Russian. The installer asks, and so does the first start of the portable version.</td>
<td><b>In the background or not</b><br>By default it waits next to the clock and the shortcut works at any time. Switch that off, and closing the window quits the app. Find it again by typing “WatchPatch” in the Start menu.</td>
<td><b>Your shortcut</b><br>Any combination with <kbd>Win</kbd>, <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>Shift</kbd>. Colours follow the light or dark mode of Windows.</td>
</tr>
</table>

## How it reads a bar

The image analysis is written from scratch in plain JavaScript, with no libraries and no AI model. See [`src/core/bar.js`](src/core/bar.js) and [`src/core/eta.js`](src/core/eta.js).

<img src="docs/how-it-reads.png" alt="Four steps: flood the background, walk each row from the right, let the rows vote, take the median speed">

One frame is never enough. A percentage appears after three frames that agree, because a moving segment of an endless bar can look like 10% for a moment. It also can’t tell 0% from 100%, since both are a box in one colour, until it has seen the bar in between.

## Accuracy

Every kind of bar is drawn by a [generator](test/fixtures/draw.js) and read at 1%, 2%, … 99%. Run `npm run errors` to get this table yourself.

| Kind of bar | Average error (points) | Worst error | Read |
|---|---:|---:|---:|
| Light theme | 0.14 | 0.29 | 99/99 |
| Dark theme | 0.14 | 0.29 | 99/99 |
| Green on grey | 0.16 | 0.31 | 99/99 |
| Dark fill | 0.14 | 0.29 | 99/99 |
| Low contrast | 0.10 | 0.23 | 99/99 |
| Thin, 3 px | 0.14 | 0.29 | 99/99 |
| Thick, 30 px | 0.14 | 0.29 | 99/99 |
| Short, 80 px | 0.50 | 1.00 | 99/99 |
| Horizontal gradient | 0.16 | 0.31 | 99/99 |
| Vertical gradient | 0.14 | 0.29 | 99/99 |
| Moving shine | 0.14 | 0.29 | 99/99 |
| Moving stripes | 0.14 | 0.29 | 99/99 |
| Rounded track | 0.16 | 0.31 | 98/99 |
| Rounded fill | 0.12 | 0.29 | 99/99 |
| Border | 0.15 | 0.29 | 99/99 |
| Border, rounded | 0.15 | 0.29 | 98/99 |
| Windows 11 style, thin track | 0.13 | 0.28 | 98/99 |
| Label on the bar | 0.18 | 0.87 | 99/99 |
| Windows copy chart, with grid | 0.21 | 1.73 | 99/99 |
| Image noise | 0.16 | 0.31 | 99/99 |
| 125% scaling, blurred edges | 0.33 | 0.55 | 99/99 |

It answers “I can’t tell” for text, buttons, cut-off bars, 300 generated photos and an empty background. At 99% the empty part is only a pixel or two wide, so a few kinds get “I can’t tell” there as well.

**Checked on a real screen (Windows 11, 150% scaling):**

| Program | Result |
|---|---|
| Chromium progress bar and CSS bars, 6 styles, light and dark | Works, within 1 point |
| Standard Windows progress bar (WinForms) | Works from start to finish |
| Windows 11 file copy, with details open | Works. The window closes itself at the end, so you get “vanished at 94%” rather than “done” |
| Old-style bars made of blocks, without a frame | Doesn’t work: the end of the bar isn’t visible |

**Cost:** watching one bar used 1.0–1.3% of the processor (8 threads, 1920×1080) and about 400 MB of memory, most of it Electron. Measure yours with `npm run test:cpu`.

## Install

You need 64-bit Windows 10 or 11.

| File | For whom |
|---|---|
| [`WatchPatch-Setup.exe`](https://github.com/awuu/watchpatch/releases/latest/download/WatchPatch-Setup.exe) | Most people. Asks for the language and adds WatchPatch to the Start menu. No administrator rights needed. |
| [`WatchPatch.exe`](https://github.com/awuu/watchpatch/releases/latest/download/WatchPatch.exe) | Portable. Just run it, delete the file to remove it. Starts a little slower. |

The files aren’t signed with a paid certificate, so Windows may show “Windows protected your PC”. Choose **More info → Run anyway**. GitHub builds them from the code in this repository ([workflow](.github/workflows/build.yml)), and `SHA256SUMS.txt` in the release holds the checksums.

## Privacy

- **Pixels stay in memory.** No image is ever saved to disk.
- **Nothing goes to the internet.** No account, no analytics, no automatic updates. The app’s windows are [blocked from the network in code](src/main/main.js), and that is [tested](test/app/e2e.js).
- **The phone panel is the one exception, and it is off by default.** While it is on, the selected area goes to phones in your home network that have the link. The link holds a random 128-bit key. The connection is plain HTTP, so use it on a network you trust, not in a café.
- **You can see what is being watched.** A frame marks it, and one click stops it.
- The only file the app writes is a small one with your settings.

## Limits

- One horizontal bar at a time. No round or vertical ones.
- The bar has to be visible. A minimised or covered window counts as “vanished”, and watching resumes when the bar is back.
- The estimate assumes the current speed. If a task keeps slowing down, the time will be too short.
- The last pixel or two can’t be told apart from the end, so “Finished” may come about 1% early on a normal bar, and 2% early on a very short one.
- The phone shows the progress while its page is open. It doesn’t get notifications.
- Only tested on one monitor so far. The maths for several monitors with different scaling is covered by unit tests.

## Build it yourself

```
npm install
npm test             # reading, time, states, phone panel: a few seconds
npm start
npm run test:app     # drives the real app on your screen, about 2 minutes
npm run build        # the installer and the portable version, in dist/
```

`src/core` turns pixels and timestamps into a percentage, an estimate and a state. It doesn’t know about Electron, so it can be tested on its own. Everything else is in `src/main` (windows, screen stream, tray, phone panel) and one folder per window. The only runtime dependency is [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), which draws the QR code. Code comments are in Polish.

## Similar programs

[Region Watch](https://github.com/SnibTech/region-watch), [Screen Ping](https://www.screen-ping.com/) and [Screen Watcher](https://github.com/kilutempest/screen-watcher) tell you that part of the screen changed or that a word appeared. If that is what you need, use one of them. WatchPatch does one narrower job: it works out how far along a bar is and when it will be done.

## License

[MIT](LICENSE). The Inter font is included under the [SIL Open Font License](src/shared/fonts/OFL.txt).
