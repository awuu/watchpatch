# WatchPatch

**Adds a time estimate to any progress bar on your screen, and tells you when it finishes or gets stuck.**

> Status: in development. Nothing to download yet. The features below describe the planned version 1.0. Progress is tracked in [PLAN.md](PLAN.md).

<!-- Etap 5: wstaw tutaj GIF, maksymalnie 10 sekund: zaznaczenie paska, czas do końca, powiadomienie -->

## Why

Some installers, exports and copy dialogs show a bar but no time. You end up checking on them every few minutes, and a frozen one looks just like a slow one.

WatchPatch reads the bar itself, so it needs no plugin and no support from the other program.

## How it will work

1. Press the shortcut and drag a box around a progress bar.
2. A small patch stays on top and shows roughly how long is left.
3. You get a notification when the task finishes, stops moving, or the bar disappears.

## Planned for 1.0

- Works with bars in any colour, in light and dark themes
- Time left, based on recent speed and rounded honestly
- Separate states for finished, stuck and lost
- Says "I can't tell" instead of guessing
- English and Polish interface

## Privacy

- Pixels stay in memory. Nothing is saved to disk.
- The app makes no network connections: no account, no analytics, no automatic updates.
- A visible outline marks what is being watched, and one click stops it.

## Limits

- Minimised windows can't be read.
- Endless spinners have no percentage, so there is no estimate for them.
- If a bar jumps or changes speed a lot, the estimate will be rough.
- Windows only for now.

## How is this different?

[Region Watch](https://github.com/SnibTech/region-watch), [Screen Ping](https://www.screen-ping.com/) and [Screen Watcher](https://github.com/kilutempest/screen-watcher) tell you that part of the screen changed or that a word appeared. If that is what you need, use one of them.

WatchPatch does one narrower job: it works out how far along a bar is and when it will be done.

## Run from source

Not runnable yet: the code arrives with stage 3 of the plan. The commands will be:

```
npm install
npm test
npm start
```

You need Node.js and Windows 10 or 11.

## How it is built

- `src/core` turns pixels and timestamps into a percentage, an estimate and a state. It doesn't depend on Electron, so it can be tested on its own.
- Electron handles the shortcut, screen capture, the patch window and notifications.

## Po polsku

WatchPatch dodaje czas do końca do każdego paska postępu na ekranie. Zaznaczasz pasek w dowolnym programie, a mała miniaturka pokazuje, ile zostało. Dostajesz powiadomienie, gdy zadanie się skończy albo utknie. Obraz nie jest zapisywany ani nigdzie wysyłany.

Projekt jest w budowie, nie ma jeszcze wersji do pobrania.
