# Home page: playlists right away

Status: approved on 2026-12-30, from the mockup "A. Controls on top". Size: medium. The home page, the header and the Start screen change, the rules of the games do not. Words are defined in `CONTEXT.md`.

## Why

The menu is too complicated, and most playlists are a click away. The home page shows 8 of the 135 Deezer presets. On a phone of 390 x 844, the first one starts at 996 px in a blind test and 1180 px in a battle, below the first screen.

## Goals

- Every preset is on the home page.
- On a phone of 390 x 844, the first row of covers is entirely visible without scrolling, in every mode.
- A game starts in two clicks: a playlist, then Start.
- No combination of search and filters leaves the player stuck on an empty page.

Not included: new presets, new game settings, accounts, saving the settings between visits.

## What the player sees

```
 m? MELODY MYSTERY            history  theme
 [ Blind test | Artist battle | Song battle ]
 [ Search, or paste a link                 ?]
 Hits  Pop  Rock  Rap  80s  90s  ...       ->
 [ YouTube | Deezer ]           135 playlists
 +--------+ +--------+
 |  ROCK  | |  POP   |
 +--------+ +--------+
 ... all of them
```

On a wide screen, mode, search and source share a line. The playlists are in 5 columns, not 6: covers take turns in 6 colors, so each column would have a single one.

**Header.** The big title becomes a small lettering next to the logo, so it takes no height from the playlists. It still plays a few bars when the page opens.

**History.** An icon in the header, on every page. It opens a panel with the playlists played before, last one first, each with its cover, its source and a button to remove it. They open in the selected mode. When there are none, the panel says so. The "Played before" section goes away.

**Mode.** One choice of three replaces "Game mode" and "Between". The Start screen says what the mode is.

**Search and filters.** Either one or the other, never both:

- Typing clears the style and the decade, so a search always looks everywhere.
- Choosing a style or a decade clears the search.
- A style and a decade can still be combined. Those that would find nothing are disabled, as today.
- When nothing is found on a source, the button to see the results of the other one stays.

**Your own playlist.** Pasted in the search field. The playlists give way to a panel with its source, an optional name and Play. Enter plays too. The explanation of where to find a link is behind a "?" in the field, when it is empty.

- A link is always read as a link, whatever the selected source.
- An id alone is told from a search by its shape: at least 6 digits for Deezer, "PL" or another known start and 18 characters for YouTube. "2000" stays a search.
- A link that is not a playlist says so.
- Once played, the link leaves the field: the playlists are there when coming back.

**Start screen.** The settings are above Start, with today's defaults: rounds (10) for a blind test, how many (16) and format (Bracket) for a battle. They are hidden once the game has started, even when the browser asks to click again.

## Approaches

1. **All playlists on the home page, settings on the Start screen.** Chosen. The page goes from about 10 to 45 kB compressed.
2. One sideways row per style. Nice to browse, but most playlists stay out of the screen.
3. Two pages, with a shorter menu. Less work, but the click stays.

## Changes in the code

- `app/page.tsx` shows `PresetBrowser`. `/playlist-presets` redirects to it.
- `components/site-header.tsx`: the lettering and the history, in the existing popover.
- `state/game-mode.ts`: one mode of three. `battleKindAtom` keeps its meaning, so links and presets do not change.
- `lib/preset-filters.ts` (new): the "one or the other" rule, as pure functions with tests.
- `lib/playlist-link.ts`: tells a link from a search, with tests.
- `features/music-quizz/game-intro.tsx` receives the settings. Changing those of a battle draws the contenders again, from the names already loaded.
- Errors that send the player back to the home page show above the playlists.
- The list of playlists logs a hydration warning in development. To fix, since it moves to the home page.
- `CLAUDE.md` says that the first 8 presets are on the home page: to update.

## Checks

- Unit tests for the filter rule and for links, ids and searches.
- In a browser, at phone and desktop sizes, in both themes: position of the first covers, search after a filter and the reverse, a pasted link, the history, one blind test and one battle with changed settings.
