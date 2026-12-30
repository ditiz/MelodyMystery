# Clear Song Names Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every answer shows a clear song, a clear artist, and a version in Latin letters.

**Architecture:** Pure functions read a YouTube title and its channel into a `SongName`. When the artist is missing or a name is in another alphabet, `clearName` asks Apple from the browser, then converts what is left letter by letter. Both players return a `SongName` instead of a string.

**Tech Stack:** TypeScript, Bun test, Next 16, no new dependency.

**Spec:** `docs/superpowers/specs/2026-12-30-song-names-design.md`

## Global Constraints

- A wrong name is worse than a messy one: when unsure, keep our own reading of the title.
- Apple gets 1.5 seconds per song in total. After a refusal, stop asking for a minute.
- No network in the tests. Tabs, double quotes, Biome clean.
- Do not touch the files the user is already editing (`data/`, `lib/lettering*`, `scripts/`, `state/music-source.ts`). Commit only when asked.

## Review Focus

- A song really called "Video", "Video Games" or "(Untitled)": never emptied or hidden as noise (Task 1).
- A quoted film or anime name (`(From "Frozen")`, `TVアニメ「鬼滅の刃」`): never taken for the song (Task 1).
- Same artist, other song in Apple's results (CUTIE STREET): refused (Task 3).
- Apple slow, offline or refusing: the game goes on with our own name (Task 3).
- Two videos of the same song on screen: they can still be told apart (Task 4).

## Tasks

### Task 1: Read a title and its channel

**Files:** Modify `lib/song-title.ts`, `lib/song-title.test.ts`

**Produces:**

- `interface SongName { artist: string; song: string; note: string; noise: string; original: string }`
- `readTitle(title: string, channel?: string): SongName`
- `nameFrom(artist: string, text: string): SongName`, for sources that already know the artist

- [ ] Write tests on real titles from the sample: Topic and VEVO channels, dashes, `:` `|` `/` when one side is the channel, quotes, noise, `ft.`, names given in two alphabets. See them fail.
- [ ] Implement. Order: remove emojis and hashtags, Topic channel, Japanese quotes, dashes, parts named after the channel, other quotes, channel alone.
- [ ] `bun test lib/song-title.test.ts` passes.

### Task 2: Latin letters

**Files:** Create `lib/latin.ts`, `lib/latin.test.ts`

**Produces:** `isLatin(text: string): boolean`, `toLatin(text: string): string`

- [ ] Tests: `Полковнику никто не пишет` → `Polkovniku nikto ne pishet`, `Би-2` → `Bi-2`, `Μίκης Θεοδωράκης` → `Mikis Theodorakis`, `봄날` → `Bomnal`, `좋은 날` → `Joeun Nal`, `몰라` → `Molla`; Japanese, Chinese and Latin text unchanged. See them fail.
- [ ] Implement with small tables, then see them pass.

### Task 3: Ask Apple

**Files:** Create `lib/apple-names.ts`, `lib/apple-names.test.ts`, `lib/clear-name.ts`, `lib/clear-name.test.ts`

**Consumes:** Tasks 1 and 2.
**Produces:**

- `findStoreName(name: SongName, heard: string): Promise<{ artist: string; song: string } | null>`, where `heard` is the title and the channel
- `clearName(name: SongName, heard?: string): Promise<SongName>`

- [ ] Tests with a fake `fetch`: accepts a result readable in the title, refuses the same artist with another song, goes through the Japanese store then the US one, returns null on timeout, pauses for a minute after a refusal, never calls Apple for a complete Latin name. See them fail.
- [ ] Implement, then see them pass.

### Task 4: Use the names in the game

**Files:** Modify `lib/youtube-titles.ts`, `lib/youtube-player.ts`, `lib/deezer-api.ts`, `lib/deezer-player.ts`, `lib/song-player.ts`, `lib/quizz.ts`, `hooks/useQuizz.ts`, `features/music-quizz/{answers,readout,game-result}.tsx`, their tests, `CLAUDE.md`

**Produces:** `SongPlayer.getName(songId): Promise<SongName | null>`, `Choice.name`, `RoundResult.name`

- [ ] Tests: `buildChoices` passes over the same name, and shows the noise only when two names would look the same. See them fail.
- [ ] Implement, then `bun test`, `bun run typecheck`, `bunx biome check`, `bun run build`.

### Task 5: Check on real titles

- [ ] Read the 675 sampled titles again: about 5% at most without an artist before Apple. Read through the changed names and fix wrong ones.
- [ ] Real names for the K-Pop, J-Pop and Anime Openings presets, and a look at the game itself.
