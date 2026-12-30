# Multiplayer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Friends play the same blind test at the same time, from browser to browser, with nothing to run.

**Architecture:** The host's browser holds the game as one small value (`RoomGame`), changed by pure functions and shared with Trystero's `makeState`, which only the host can write. Players send a name and answers with `makeUserState`. The page of a blind test becomes a room when its address has `?room=`.

**Tech Stack:** Next 16, React 19, Bun test, `trystero` 0.27, `uqr` (QR code, no dependency).

**Spec:** `docs/superpowers/specs/2026-12-30-multiplayer-design.md`

## Global Constraints

- Words: Room, Host, Scoreboard. A player who joins is never a "guest". Never "quiz" on screen.
- `appId` is `melody-mystery.vercel.app`, `maxUsers` is 8, a `RoomGame` stays under 16 KiB.
- Links: `/quizz/<id>?room=<room>` and `/quizz/deezer/<id>?room=<room>`. Existing links do not change.
- Hidden until Task 6: "Play with friends" only shows in development or with `NEXT_PUBLIC_ROOMS=1` at build time. In production, `?room=new` opens a room, for the trial on phones.
- A solo game does not load the code of rooms: `next/dynamic` for the screens, `import()` for Trystero.
- Only the host calls `getName`. No network in the tests. Biome clean. Commit on `main`, stage files by name, never push.

## Review Focus

- The host opens their own link in a second tab: two referees would write the same game. The second tab says the room is already open (Task 2).
- React mounts twice in development, and Trystero throws when a room is joined twice (Task 2).
- A link cut by a chat app: "This link is not complete", not 20 seconds of waiting (Task 1).
- A name that is empty, only spaces, or very long, also from a modified client (Task 1).
- `elapsedMs` negative, `NaN` or missing in an answer: never more than 100 points (Task 4).

## Files

| File                         | What it does                                   |
| ---------------------------- | ---------------------------------------------- |
| `lib/room.ts`                | The rules, pure                                |
| `lib/room-link.ts`           | Room ids and links                             |
| `lib/room-connection.ts`     | The only file that knows Trystero              |
| `lib/room-memory.ts`         | Name and way of playing, in `localStorage`     |
| `hooks/useRoomConnection.ts` | One connection for as long as the page is open |
| `hooks/useRoomHost.ts`       | The referee: who is there, then the rounds     |
| `features/room/`             | The screens                                    |

## Step 1: the room

### Task 1: Rules and links

**Files:** Create `lib/room.ts`, `lib/room-link.ts` and their tests, `lib/room-memory.ts`.

**Produces:**

- `type Speakers = "host" | "everyone"`, `MAX_PLAYERS = 8`, `MAX_NAME = 20`
- `interface RoomPlayer { id: string; name: string; isAway: boolean }`
- `interface RoomGame { phase: "lobby"; speakers: Speakers; playlistName: string; players: RoomPlayer[] }`
- `cleanName(text: string): string`, `isProfile(value: unknown): value is { name: string }`
- `openGame(speakers, playlistName): RoomGame`
- `seatPlayer(game, id, name): RoomGame`: adds, renames, or brings back. The host is seated first
- `removePlayer(game, id): RoomGame`: gone from the lobby, away once the game has started
- `newRoomName(): string`, `isRoomId(text): boolean`, `hostOf(roomId): string`
- `roomPath(playlist, room): string`, `roomLink(playlist, origin, room): string`, `NEW_ROOM = "new"`
- `readRoomMemory(): { name: string; speakers: Speakers }`, `saveRoomMemory(memory)`

- [x] Failing tests: names are trimmed, inner spaces joined, cut at 20 characters; `isProfile` refuses `null`, a number, `""`, `"   "` and 21 characters; seating twice does not add a second player; a player who comes back is no longer away; functions return the same object when nothing changes (no useless message); a room id cut anywhere is refused; `~` is not encoded in the link; both sources.
- [x] Implement, tests pass, commit `feat: add the rules and links of a room`.

### Task 2: The connection

**Files:** Create `lib/room-connection.ts`, `hooks/useRoomConnection.ts`, `hooks/useRoomHost.ts`. Modify `package.json`.

**Produces:**

- `connectRoom(target: { roomId: string } | { newRoom: string }): Promise<RoomConnection>`
- `interface RoomConnection { roomId; selfId; isHost; game: SharedState<RoomGame | null>; profiles: UserState<{ name: string } | null>; isHere(userId): boolean; onPresence(fn): () => void; onError(fn): () => void; leave(): Promise<void> }`
- `type RoomFailure = "broken-link" | "open-elsewhere" | "full" | "no-relay" | "no-direct-link" | "not-found" | "unsupported"`
- `useRoomConnection(target | null): { connection, game, isHostHere, failure, retry }`
- `useRoomHost(connection, { name, speakers, playlistName })`

- [x] `bun add trystero uqr`.
- [x] One tab per room and browser: hold `navigator.locks` under the room id while connected, wait 3 seconds for it (a reload frees it late), then fail with `open-elsewhere`.
- [x] ~~A new connection waits for the last `leave()` to end.~~ Coming back to a room reloads the page (see the limits in the spec).
- [x] `not-found` after 20 seconds without the host, `no-direct-link` instead when Trystero reported `peer-connect-failed`. Both go away by themselves if the host shows up.
- [x] Try it with two real browsers in Task 3, commit with it.

### Task 3: The screens

**Files:** Create `features/room/{room,room-form,room-invite,room-players}.tsx`, `features/music-quizz/playlist-intro.tsx`. Modify `lib/constants.ts` (`SHOWS_ROOMS`), `features/music-quizz/{music-quizz,game-intro,copy-link-button}.tsx`.

- [x] `PlaylistIntro`: the cover, the name and the text of the Start screen, taken out of `GameIntro` and shared.
- [x] "Play with friends" on the Start screen of a blind test links to `?room=new`: a name, "Where is everyone?" (In the same room, Each at home), "Open the room". The address then holds the room id, without a new page.
- [x] Host: QR code, copy, share (where the browser has it), players, the way of playing. The others: invitation with the name of the host, Join, then the players and "`<host>` starts the game".
- [x] Every failure has its sentence, and "Try again" when trying again can help. Host gone: the screen stays, with a message.
- [x] In two browsers, Chromium and WebKit, on a production build: open, join, a third player, leave, reload of a player, reload of the host, second tab, cut link, wrong room, both themes, phone and desktop sizes. A solo game loads no code of rooms.
- [x] Commit `feat: open a room and join it from another browser`.

**STOP.** Trial on real phones through an HTTPS tunnel. Mathieu decides to go on, or to add a relay first.

## Step 2: a game in the same room

### Task 4: Rules of a game

**Files:** Modify `lib/room.ts`, `lib/room.test.ts`.

**Produces:**

- `phase: "lobby" | "searching" | "guessing" | "answered" | "over"`; `RoomGame` gets `round`, `nbRound`, `choices: Choice[]`, `answerId: string | null`; `RoomPlayer` gets `points`, `nbFound`, `hasAnswered`, `isWatching`, `last: { choiceId: string; points: number } | null`
- `interface RoomAnswer { round: number; choiceId: string; elapsedMs: number }`, `isRoomAnswer(value: unknown)`
- `searchSong(game)`, `startRound(game, choices)`, `markAnswered(game, id)`, `isRoundOver(game)`, `showAnswer(game, answerId, answers: Record<string, RoomAnswer>)`, `endGame(game)`, `backToLobby(game)`, `rankPlayers(game): (RoomPlayer & { rank: number })[]`

- [x] Failing tests: a full game with three players; the answer is not in the game before it is shown; an answer for another round is ignored; someone away or watching is not waited for; nobody left to wait for ends the round; negative, `NaN` and missing `elapsedMs` never give more than 100 points; equal points share a rank; 20 rounds with 8 players and long names fit in 16 KiB.
- [x] Implement, commit.

### Task 5: Playing it

**Files:** Create `hooks/useNextSong.ts`, `hooks/useRoomPlayer.ts`, `hooks/useWakeLock.ts`, `features/room/{room-round,scoreboard,room-result}.tsx`. Modify `hooks/{useQuizz,useRoomHost}.ts`, `lib/room-connection.ts` (`answers`), `features/music-quizz/{answers,readout}.tsx`.

- [x] `useNextSong`: the search of `useQuizz` (`playNextSong`), returns `{ answerId, choices }`, `"autoplay"` or an error message. A solo game behaves as before.
- [x] Host: Start, first answer of each player kept, "Show the answer" once the host has answered, "Next song", "Play again".
- [x] `Answers` and `Readout`: a choice made, not right or wrong yet, "Waiting for `<names>`".
- [x] Full games in two browsers, on YouTube and Deezer. A solo blind test and a battle. Commit.

## Step 3: each at home

### Task 6: Every device plays

**Files:** Modify `lib/song-player.ts` (`play(songId, start?): Promise<number>`), both players, `lib/room.ts` (`song: { songId: string; start: number } | null`), `hooks/useRoomPlayer.ts`, `features/room/*`. Remove `HAS_ROOMS`.

- [x] Join calls `unlock()`. The count starts with the sound of the device. "Listen" on `autoplay` or after 4 seconds. A song that does not play here is said, and can still be answered.
- [x] Tests of the players for `start`. Full games in two browsers, on both sources.
- [x] `CONTEXT.md`, `CLAUDE.md`, `README.md`, all checks, a production build, commit. Trial in production when Mathieu pushes.
