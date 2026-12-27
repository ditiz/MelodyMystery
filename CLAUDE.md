# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Melody Mystery is a free blind test game: it plays an extract from a YouTube or Deezer playlist and the player picks the right title out of four.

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

There is no database and no environment variable. Everything runs in the browser except `app/api/deezer`.

**A game** lives in `hooks/useQuizz.ts`: a small state machine (`loading`, `ready`, `searching`, `guessing`, `answered`) that shuffles the playlist, tries songs until one plays, and builds the choices. The rules (choices, score, where a song starts) are pure functions in `lib/quizz.ts`. Its state is local to the page, so leaving the page ends the game. Jotai atoms (`state/`) only hold what must survive a page change: score, number of rounds, errors shown on the home page, and the selected source.

**Music sources** implement `SongPlayer` (`lib/song-player.ts`), and the game does not know which one it is using. `play()` must reject with a `PlaybackError`, whose reason decides what happens next: `refused` tries the next song, `autoplay` goes back to the Start button, `timeout` gives up after two in a row. To add a source: write its player, then follow the type errors from `MusicSource` in `lib/music-source.ts`, and extend `lib/playlist-link.ts` and `lib/playlist-history.ts`.

- `lib/youtube-player.ts` wraps the iframe player. The YouTube playlist is only used to list video ids. Never let it drive playback (`nextVideo`, `setShuffle`): it moves to another song by itself and changes the question. The player stays hidden because the title and the video give the answer away.
- `lib/deezer-player.ts` plays 30 seconds previews. Deezer refuses calls from browsers, so they go through `app/api/deezer`. Preview links expire after 15 minutes and are renewed during long games.

**Compatibility to keep:** YouTube games are at `/quizz/<id>` and Deezer ones at `/quizz/deezer/<id>`, because YouTube links were shared before Deezer existed. The history in `localStorage` is a `name:id;name:deezer/id` string that players already have in their browsers.

**Styles:** Tailwind 4, with no config file: the theme is in `app/globals.css`. `components/ui` holds shadcn components built on the `radix-ui` package.

## Things to know

- YouTube only sends about the first minute of a video to automated browsers (Playwright, headless Chrome). Songs that start later wait 6 seconds, then restart near the beginning. This does not happen to real visitors, so measure YouTube playback in a normal browser.
- Many videos refuse to be embedded and nothing says so beforehand: oEmbed answers normally for them. The only way to know is to try to play them.
- Deezer's terms forbid commercial use and require its logo to be visible (`features/music-quizz/deezer-credit.tsx`). Ads or payments would break them.
- `agentRules: false` in `next.config.ts` stops `next dev` from writing an `AGENTS.md`.
