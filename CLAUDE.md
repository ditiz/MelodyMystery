# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Melody Mystery is a free music game with two modes, played on a YouTube or Deezer playlist. In a blind test, a song plays and the player picks its title out of four, alone or with friends. In a battle, the player chooses between two artists or two songs, until their favorite is left. `CONTEXT.md` defines the words to use.

## Workflow

- Solo side project: commit directly on `main`. No branches, worktrees or PRs.
- Pushing `main` deploys to production (Vercel, melody-mystery.vercel.app). Only push when asked.
- Commit messages follow `feat:`, `fix:`, `chore:`...

## Commands

Bun is the package manager, script runner and test runner. Do not use npm or npx.

```bash
bun install
bun run dev
bun run build
bun run typecheck                          # generates the route types, then tsc
bun run check                              # Biome: lint, format, sort imports, with fixes
bun test                                   # all tests
bun test lib/quizz.test.ts                 # one file
bun test lib/quizz.test.ts -t "pickStart"  # one test or group
```

Lefthook runs Biome and the tests before each commit. Next itself runs on Node 24, set by `engines` in `package.json`, which overrides the older version in the Vercel project settings. `bun --bun next build` crashes with Bun 1.3.10.

## Architecture

There is no database, no server of ours and no environment variable. Everything runs in the browser except `app/api/deezer`.

**A blind test** lives in `hooks/useQuizz.ts`: a small state machine (`loading`, `ready`, `searching`, `guessing`, `answered`) that tries songs until one plays, and builds the choices (`lib/next-song.ts`). `createSongQueue` decides which song comes next. The rules (choices, score, where a song starts) are pure functions in `lib/quizz.ts`. The four choices have different artists when the playlist allows it: `buildChoices` tries 12 songs before it repeats one. Its state is local to the page, so leaving the page ends the game. Jotai atoms (`state/`) only hold what must survive a page change: the playlist and rounds of the last game (for the result page), number of rounds, errors shown on the home page, the selected source, mode and battle settings, what the presets are filtered by.

**A battle** lives in `hooks/useBattle.ts`. Its rules (`lib/battle.ts`) are pure functions on seat numbers, and its whole state is the list of winners: Undo removes the last one. Who sits where is up to `lib/roster.ts`, which gives the seat to someone else when none of their songs plays. This takes seconds on YouTube, so the hook prepares the next duels in advance. The result is on the same page, so that the final can be undone too.

**A room** is a blind test with friends (`?room=` in the address, `features/room/`), game after game with the same people. There is no server: browsers meet on public Nostr relays, then talk directly to each other, with Trystero (`lib/room-connection.ts`). A game played alone must not load any of this code.

- The host's browser decides everything. `lib/room.ts` has the rules, pure functions on `RoomGame`, the value that everyone receives: it must stay under 16 KiB and never hold the answer before it is shown. `lib/room-referee.ts` leads the games, without React nor network. The others only send a name and answers, which are checked (`isProfile`, `isRoomAnswer`): they can send anything.
- Change the number in `APP_ID` with the shape of `RoomGame`. Pages opened before a deployment do not understand the new one, and must not meet it.
- `useRoomMusic` is what this device plays, `useRoomRound` is the round as this device lives it: each one counts its points from its own first sound. Only the host asks for names (`getName`).
- The page must not change while a room is open: links are cut when it does. The address follows with `history.replaceState`, and the host chooses the next playlist in the same page (`onChoose` of the preset browser).
- Coming back to a room reloads the page. Relays repeat the last seconds to a page they know, which then answers old calls and loses 15 seconds or more.
- A phone stops the page of a host who goes to another app, to send the link for example: nobody gets in until they come back. The screens say so, and `useWakeLock` keeps the phone awake.
- The screens of a room replace each other in one page: `useTapGuard` ignores taps for a moment after each change, or the second tap of a double tap on Join would press Leave.
- One tab per room and browser (`navigator.locks`): Trystero takes two tabs for the same person. To test with two players on one computer, use a private window.

All three get their player from `hooks/useSongPlayer.ts`, and a blind test finds its songs with `lib/next-song.ts`, alone or in a room.

**Music sources** implement `SongPlayer` (`lib/song-player.ts`), and the game does not know which one it is using. `play()` must reject with a `PlaybackError`, whose reason decides what happens next: `refused` tries the next song, `autoplay` goes back to the Start button, `timeout` gives up after two in a row (in a battle, the Listen button is there to try again). `canPlay()` tries a song without a sound, and must not disturb the one that plays. `unlock()` is for a click that asks for its song later, like the Start of a battle: the click has to reach the player, or Safari refuses the song. `readName()` is free to call for a whole playlist, `getName()` is not: it may ask Apple. To add a source: write its player, then follow the type errors from `MusicSource` in `lib/music-source.ts`, and extend `lib/playlist-link.ts` and `lib/playlist-history.ts`.

- `lib/youtube-player.ts` wraps the iframe player. The YouTube playlist is only used to list video ids. Never let it drive playback (`nextVideo`, `setShuffle`): it moves to another song by itself and changes the question. The player stays out of sight (`offstage` in `globals.css`) because the title and the video give the answer away, but never with `display: none`: YouTube then swaps its video for a new one once it plays, which Safari refuses to start. A second one, muted, is only opened by battles to find out which videos play (`lib/youtube-checker.ts`).
- `lib/deezer-player.ts` plays 30 seconds previews. Deezer refuses calls from browsers, so they go through `app/api/deezer`. Preview links expire after 15 minutes and are renewed during long games.

**Song names** (`SongName` in `lib/song-title.ts`) have an artist, a song, a note, and the original name when it was in another alphabet. `readTitle` gets them from a YouTube title and its channel. `lib/clear-name.ts` completes the names that have no artist or are not in Latin letters: it asks Apple (`lib/apple-names.ts`), then converts Russian, Greek and Korean letter by letter (`lib/latin.ts`). A wrong name is worse than a messy one: Apple's answer is only used when it can be checked against the title. Apple allows about 20 calls a minute per player, so never ask it for a name that is already clear.

**The home page** is the list of all presets (`features/playlist-presets/preset-browser.tsx`), and must show some without scrolling, on a phone too: anything that can wait goes on the Start screen (`features/music-quizz/game-intro.tsx`), like the settings of a game. Its one field searches, and opens a playlist when a link or an id is pasted (`readTyped` in `lib/playlist-link.ts`). A search and filters are never on together (`lib/preset-filters.ts`): choosing one clears the other. The history is in the header.

**Presets** are in `data/playlists.json` (YouTube) and `data/deezer-playlists.json`, the first ones being the first seen. Each has `styles` to filter by, from `lib/playlist-styles.ts`. Those with the style `artists` are made for one artist, and hidden from artist battles. Decades are not written down: they are read in the name and the description. The search (`lib/preset-search.ts`) forgives typos and also looks at who plays in each playlist, from `data/playlist-artists.json`. After adding presets, run `python3 scripts/playlist-artists.py`, then `bun run check`, to update that file: a test fails until then.

**Hits.** Artist presets do not play their whole playlist: a blind test keeps the 25 biggest hits of the artist, a battle 40 (`lib/hits.ts`). With fewer than 10, the playlist is played as it is. On Deezer, the server asks for the top songs of the `artistId` of the preset, because the playlists miss many hits. On YouTube, the player keeps the most viewed videos, from `data/youtube-hits.json`. Each song is there once, and medleys are left out: two answers would be right. After adding a YouTube artist preset, run `python3 scripts/youtube-hits.py` (a few minutes): a test fails until then. Run it from time to time too, new videos are ignored until it does. In these games the four choices can have the same artist: guests would otherwise fill the wrong answers and give the right one away.

**Compatibility to keep:** `/playlist-presets` redirects to the home page. YouTube games are at `/quizz/<id>` and Deezer ones at `/quizz/deezer/<id>`, because YouTube links were shared before Deezer existed. Battles are at `/battle/<artists|songs>/<youtube|deezer>/<id>`. The history in `localStorage` is a `name:id;name:deezer/id` string that players already have in their browsers.

**Styles:** Tailwind 4, with no config file: the theme is in `app/globals.css`. `components/ui` holds shadcn components built on the `radix-ui` package.

**Design:** everything comes from the three pillars of the logo, seen as an equalizer.

- _Logo_ (`public/logo.svg`) is an "m" whose last leg is a question mark. `app/icon.svg` is the same one redrawn on 16 pixels for browser tabs, with wider gaps. `app/favicon.ico` (16 and 32 from the icon, 48 from the logo) and `app/apple-icon.png` are made from them: update all four together.
- _Lettering_ (`lib/lettering.ts`, `components/lettering.tsx`) sets words whose letters are bars of different heights: the title, the covers, the points, the score. It uses the width axis of the Anybody font so that strokes are not distorted, and `lib/lettering-metrics.json` so that the layout needs no measuring and works on the server. Run `uv run scripts/lettering-metrics.py` if the font ever changes. It is decorative: write the same text for screen readers next to it.
- _Covers_ (`lib/cover.ts`) are drawn from the playlist id, so a playlist looks the same everywhere. Presets take turns instead: a test checks that neighbours differ in 2 to 5 columns. In 6, each column would have a single color.
- _Pillars_ (`features/music-quizz/answers.tsx`, `.pillar` in `globals.css`) are the four answers. They stand on a wide screen and lie down on a narrow one. The text never moves, only the cap does. A duel (`features/battle/duel.tsx`) has two of them, and the one that beats is the one being heard.
- _Pigments_ (`lib/pigments.ts`) are the four answer colors, always in that order, the same in both themes. Right and wrong are never told by color alone.

## Things to know

- YouTube only sends about the first minute of a video to automated browsers (Playwright, headless Chrome). Songs that start later wait 6 seconds, then restart near the beginning. This does not happen to real visitors, so measure YouTube playback in a normal browser.
- Safari only lets YouTube start a video with sound when a tap has reached that video: a new one, or a song asked after the tap is over, is refused. Chrome counts taps per page, so what works there can fail on every iPhone. Playwright's WebKit with an iPhone device shows it: `onAutoplayBlocked`, then back to the Start button or a silent duel.
- Deezer has fewer previews on the production server than from other countries: some playlists have 40 at home and none there. Before adding a Deezer preset, count them at `https://melody-mystery.vercel.app/api/deezer/playlists/<id>`.
- Many videos refuse to be embedded and nothing says so beforehand: oEmbed answers normally for them. The only way to know is to try to play them.
- Deezer's terms forbid commercial use and require its logo to be visible (`features/music-quizz/deezer-credit.tsx`). Ads or payments would break them.
- iPhones before iOS 17.4 have no `Promise.withResolvers` nor `AbortSignal.any`, and Next does not add them. `lib/old-browsers.ts` does, from `instrumentation-client.ts`. The WebKit of Playwright is always the latest one and shows nothing of it: check newer features on caniuse, and add them there.
- `agentRules: false` in `next.config.ts` stops `next dev` from writing an `AGENTS.md`.
