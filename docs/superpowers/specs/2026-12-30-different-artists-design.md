# Different artists in the choices

Status: approved on 2026-12-30. Size: small change.

## Why

Two of the four answers are often by the same artist, which looks like a mistake. Measured on random draws from the Deezer presets: about 1 round in 10 for playlists with various artists, nearly 1 in 2 for Bollywood Classics.

The game gets a bit easier: recognizing the singer is then enough to answer. This is fine for a blind test.

## What changes

- The four answers are by four different artists whenever the playlist allows it. A song whose artist is already shown is set aside, and another one is tried.
- After 12 songs tried, the buttons left are filled with those set aside. One-artist playlists keep working, without loading 200 names from YouTube.
- What the source says is checked first. A name is only completed by Apple when it may be shown.
- Two artists are the same under the rule of the battles: no case, no accent, no guests. "Drake" and "Drake & Future" are two artists.
- An unknown artist is never a repeat.

## Changes in the code

- `lib/quizz.ts`: `buildChoices` takes `readName` and `getName`.
- `lib/song-title.ts`: `artistKey`, taken out of `lib/battle.ts`, is shared by both modes.
- `hooks/useQuizz.ts`: gives the player to `buildChoices`.

## Approaches

- **A. Set repeats aside while building the choices. Picked.** Few names to load. A playlist where almost everything is by one artist may still show a repeat that was avoidable.
- **B. Read every name when the game starts.** Exact, but up to 200 calls to YouTube before the first song.
- **C. Only avoid the artist of the right answer.** Simpler, but two wrong answers could still share an artist.
