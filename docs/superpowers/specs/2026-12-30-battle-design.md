# Battle mode

Status: approved on 2026-12-30. Size: new mode. Words are defined in `CONTEXT.md`.

## Why

The blind test asks what you know. A battle asks what you like: two contenders, one choice, until your favorite of the playlist is left.

## What the player sees

**Home page.** "Blind test" (default) or "Battle", above the settings. Presets, history and pasted links open the selected mode. The settings of a battle:

| Setting    | Values                 | Default |
| ---------- | ---------------------- | ------- |
| Between    | Artists, Songs         | Artists |
| Format     | Bracket, Winner stays  | Bracket |
| Contenders | 8, 16, 32              | 16      |

**A duel.** Two pillars with both names. In an artist battle the song playing is written under the artist, in a song battle the artist is under the song. One extract starts by itself. Each pillar has two separate buttons, Listen and Choose. The pillar being heard is the one that moves.

- Bracket: the left one plays first. "Winner stays": the winner keeps its side, the new one plays first.
- Choosing starts the next duel right away. Undo goes back one duel, as many times as wanted, the last one included.
- An artist who comes back plays another of their songs when the playlist has one.

**The result.** The winner in large, with its song playing. Below it, the finalist and the semi-finalists (Bracket), or the three others who won the most duels (Winner stays).

## Who competes

- Artists are drawn at random, with more chances when they have more songs in the playlist. Songs have equal chances, and the same song never comes twice: a video and its lyrics version are one song.
- A bracket takes the biggest of 4, 8, 16 or 32 that the playlist can fill. "Winner stays" takes everyone up to the setting. Below 4, back to the home page with an error.
- Songs without a known artist are left out of artist battles, and so is "Various Artists".
- One-artist playlists (style `artists`) are hidden from the presets in an artist battle.
- A contender that cannot be played is replaced by another one before it is seen. When nobody is left to replace it, it stays, without music.

## Limits

- Leaving or reloading the page ends the battle, like the blind test.
- On YouTube the first duel waits for the titles of the whole playlist, 200 at most. 50 titles took about a second.
- Apple allows about 20 name searches a minute, so it is only asked about contenders about to be seen, never about the whole playlist.

## Changes in the code

- `lib/battle.ts` (new): the rules, as pure functions on seat numbers. A battle is its list of winners, so Undo removes the last one.
- `lib/roster.ts` (new): who sits where. Finds a song that plays for each seat, or gives the seat to someone else.
- `lib/song-player.ts`: `readName` (what the source says, without asking Apple) and `canPlay` (tries a song without a sound). YouTube needs a second hidden player for it, `lib/youtube-checker.ts`.
- `hooks/useSongPlayer.ts` (new): creating the player and loading the playlist, taken out of `useQuizz` and shared.
- `hooks/useBattle.ts`, `features/battle/` (new): the game and its screens.
- `/battle/<artists|songs>/<youtube|deezer>/<id>` (new). Existing addresses do not change. Artists or songs is part of the link, because an artist battle on a one-artist playlist cannot start. The other settings are not.
- `state/game-mode.ts` (new): the mode and the settings.

## Checks

- Unit tests for the rules, the draw, the roster and the links.
- Full battles in a browser, on Deezer and YouTube, in both formats, at phone and desktop sizes, plus a blind test since it now shares code.

## Not included

Voting, online play, saved battles, sharing a result.
