# Artist Hits Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Games on an artist preset play the biggest songs of the artist, instead of any song of the playlist.

**Architecture:** The game says how many hits it wants when it loads a playlist. On Deezer, our server answers with the top songs of the artist. On YouTube, the player keeps the most viewed videos, listed in a file written by a script. Without enough hits, both use the playlist as before.

**Tech Stack:** TypeScript, Bun test, Next 16, Python 3 for the script, no new dependency.

**Spec:** `docs/superpowers/specs/2026-12-30-artist-hits-design.md`

## Global Constraints

- 25 hits in a blind test, 40 in a battle, and the playlist as before under 10.
- Links do not change. Playlists that are not artist presets do not change.
- No network in the tests. Biome clean. Commit on `main`, never push.
- `docs/superpowers/specs/2026-12-30-home-page-design.md` belongs to other work: never commit it.

## Review Focus

- The last songs of the list refuse to play: with 25 songs instead of 100 this is likely on YouTube, and today it ends the game (Task 3).
- Deezer fails while the links are renewed, 10 minutes into a game: the songs of the game must still be known (Task 1).
- A song battle of 32 on an artist preset (Task 3).
- `?hits=` with nonsense: "abc", "-5", "0" (Task 1).
- A video of the file is no longer in the playlist (Task 2).

## Tasks

### Task 1: Deezer

**Files:** Create `lib/hits.ts`, `lib/hits.test.ts`. Modify `data/deezer-playlists.json`, `types/Playlist.ts`, `lib/deezer-api.ts`, `lib/deezer-api.test.ts`, `lib/playlist-presets.test.ts`, `app/api/deezer/playlists/[playlistId]/route.ts`, `lib/song-player.ts`, `lib/deezer-player.ts`, `lib/youtube-player.ts`, `hooks/useSongPlayer.ts`, `hooks/useQuizz.ts`, `hooks/useBattle.ts`

**Produces:**

- `lib/hits.ts`: `MIN_HITS = 10`, `BLIND_TEST_HITS = 25`, `BATTLE_HITS = 40`, `readNbHits(text: string | null): number` (a whole number from 1 to 40, otherwise 40)
- `PlaylistPreset.artistId?: number`
- `fetchArtistHits(artistId: number, nbHits: number): Promise<DeezerSong[]>`
- `fetchSongs(playlistId: string, nbHits: number): Promise<DeezerSong[] | null>`, used by the route with `?hits=`
- `SongPlayer.loadPlaylist(playlistId: string, nbHits: number): Promise<string[]>`
- `useSongPlayer(playlist, nbHits, onLoaded)`

Steps:

- [ ] Tests of `readNbHits`: `"25"` gives 25. `null`, `"abc"`, `"-5"`, `"0"`, `"2.5"` and `"999"` give 40.
- [ ] Tests of `fetchArtistHits`, on a mocked answer of `https://api.deezer.com/artist/412/top?limit=100`: keeps the order; drops a track without preview; of "Halo" and "Halo (Live)" keeps the first; drops "Thank God It's Christmas", "Happy Xmas (War Is Over)" and "Mon plus beau Noël" but keeps "Santa Rosa"; stops at `nbHits`.
- [ ] Tests of `fetchSongs`: Queen's preset (`4696861764`) returns the hits; with 9 hits, or when the first call fails, it returns the playlist; `"42"` only asks for the playlist.
- [ ] Test on presets: on Deezer, those with the style `artists` have a whole `artistId`, all different, and the others have none.
- [ ] See them fail, implement, see them pass. Same version means the same `nameKey(nameFrom(artist, title).song)`. The ids were found with Deezer's artist search, and checked on their top songs.
- [ ] In `lib/deezer-player.ts`, renewing links adds to the known songs instead of replacing them.
- [ ] `bun run typecheck`, `bun run check`, `bun test`, then commit `feat: play the hits of the artist on Deezer`.

### Task 2: YouTube

**Files:** Create `scripts/youtube.py`, `scripts/youtube-hits.py`, `data/youtube-hits.json`. Modify `scripts/playlist-artists.py`, `data/playlists.json`, `data/playlist-artists.json`, `lib/hits.ts`, `lib/hits.test.ts`, `lib/youtube-player.ts`, `lib/playlist-presets.test.ts`

**Consumes:** `MIN_HITS`, `BATTLE_HITS`, `loadPlaylist(playlistId, nbHits)`

**Produces:**

- `scripts/youtube.py`: `get(url, body=None) -> str`, `find(node, key)`, `playlist_videos(playlist_id) -> list[Video]` with `Video(id, title, channel)`, moved out of `playlist-artists.py`
- `data/youtube-hits.json`: `{ [playlistId]: videoId[] }`, most viewed first, 40 at most
- `pickHits(songIds: string[], hits: readonly string[] | undefined, nbHits: number): string[]`

Steps:

- [ ] Tests of `pickHits`: order of the hits, not of the playlist; ignores a hit that left the playlist; stops at `nbHits`; returns the playlist untouched with 9 hits, or without a list.
- [ ] Test on presets: the keys of the file are the ids of the YouTube presets with the style `artists`, each with 10 to 40 different videos.
- [ ] Replace two ids in `data/playlists.json`: The Rolling Stones by `RDCLAK5uy_m-YfFGpoxNW6A0UvV8lLaYr_NRI8jL86g` (17 of their 25 hits) and Taylor Swift by `RDCLAK5uy_k1272v-yXtLJm7gmMiAxjOl-vh5aEC11A` (24 of 25).
- [ ] Write the script. Views come from `POST https://www.youtube.com/youtubei/v1/player`, 6 calls at once: about 80 seconds in total. It fails loudly when a playlist has fewer than 10 videos with views.
- [ ] Run both scripts at the same time. `playlist-artists.json` should only change for the two new ids, and for playlists that changed since.
- [ ] See the tests pass, same checks as Task 1, then commit `feat: play the most viewed videos of the artist on YouTube`.

### Task 3: The game with a short list

**Files:** Modify `hooks/useQuizz.ts`, `CONTEXT.md`, `CLAUDE.md`, the spec

- [ ] In `playNextSong`, when the songs left all refuse, shuffle the playlist again and go on. Give up once every song had its chance: `queue.length + playlist.length` tries.
- [ ] `CONTEXT.md`: **Hit**, one of the most popular songs of an artist, only used for one-artist playlists. `CLAUDE.md`: where hits come from, `artistId`, and the script to run after adding a YouTube artist preset. In the spec, what changed since: the game asks for a number of hits, so `lib/deezer-player.ts` changes and there is no rule in `lib/quizz.ts`.
- [ ] In a browser, against `bun run dev`: a Deezer blind test (Ed Sheeran) where every song is a hit; the same with most previews blocked, still playing after the list has run out; a YouTube one (Taylor Swift); a song battle of 32 (Queen); a preset with various artists, unchanged.
- [ ] `bun run build` and the same checks, then commit `fix: keep playing when the last songs of a playlist refuse`.
- [ ] Count the hits with a preview from here for the 35 presets. The count on the live site has to wait for a push.
