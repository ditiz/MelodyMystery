# Clear song names

Status: approved on 2026-12-30. Size: small change.

## Why

YouTube titles make the answers hard to recognise: no artist, "(Official Video) [HD]" everywhere, and names in alphabets the player cannot read. Every answer should show a clear song, a clear artist, and a version in Latin letters.

Measured on 675 titles from the YouTube presets: 28% show no artist today. For 113 of those 186, the channel name is the artist, and we already receive it.

## What the player sees

```
 YOASOBI                 Third Eye Blind          Metallica
 Idol                    Semi-Charmed Life        One
 アイドル
```

- The artist, then the song, then a small line when there is something to add.
- The small line holds the original name when it was in another alphabet, and extras that mean something: "(Live)", "ft. Rihanna".
- "(Official Video)", "[HD]", "Lyrics" and the like are hidden, unless they are the only difference between two answers on screen.
- The same names are used in the answers, the sentence after an answer, and the result page.

## How a name is found

1. **Read the title and the channel.** An "Artist - Topic" channel gives the artist, and the whole title is the song. Otherwise read `Artist - Song`, `Artist: Song`, `Artist | Song`, `Artist「Song」`, `Artist 'Song'`. If there is still no artist, use the channel when it is clearly the artist's (`...VEVO`, or its name is in the title). When only noise follows the dash ("Sailor Moon OP 1 - 1080p HD"), it is not a song name.
2. **Stop there if there is an artist and everything is in Latin letters.** This is the case for most songs.
3. **Otherwise ask Apple**, from the browser:
   - Search the US store. Accept a result only if both its artist and its song can be read in the YouTube title or channel.
   - For Japanese, search the Japanese store with the original name instead, accept only the same song name, then read that track's name in the US store. This is two calls. It gave アイドル → Idol, 紅蓮華 → Gurenge, 怪獣 → Kaiju, and avoids the wrong song the US search gave for CUTIE STREET.
4. **Whatever is still not in Latin letters** is converted letter by letter for Russian, Greek and Korean (Apple has no Korean store to check against). Japanese and Chinese stay as they are: converting them that way gives wrong readings.

A wrong name is worse than a messy one: when unsure, keep our own reading of the title.

## Limits

- Apple gets 1.5 seconds per song in total, while the music loads. Calls took about 0.3 seconds each, 0.4 at most. After that, our own reading is shown.
- Apple allows about 20 calls a minute. When it refuses, stop asking for a minute. A 10-round J-Pop game should need roughly 55 to 80 calls over 3 to 4 minutes, so a fast player may see some names without Apple's help.
- A name is looked up once per page load, then remembered.

## Changes in the code

- `lib/song-title.ts`: reads a title and a channel into `{ artist, song, note, noise, original }`. Replaces `splitTitle`.
- `lib/latin.ts` (new): tells whether a text is in Latin letters, converts Russian, Greek and Korean. Our own small tables, no new dependency.
- `lib/apple-names.ts` (new): the Apple calls and the rules to accept a result.
- `lib/clear-name.ts` (new): runs steps 2 to 4, for both sources.
- `lib/youtube-names.ts` (was `youtube-titles.ts`): keeps the channel name and runs the steps above.
- `SongPlayer.getName` replaces `getTitle` and returns this name instead of a string, and `Choice` and `RoundResult` carry it. Deezer already knows its artist and song, so it only goes through steps 3 and 4 for other alphabets.
- `answers.tsx`, `readout.tsx`, `game-result.tsx`: show the parts.
- `CLAUDE.md`: a few lines on where names come from.

## Checks

- Unit tests on real titles from the sample, for reading, conversion, and accepting or refusing Apple's results. No network in the tests.
- Run the 675 titles again: at most about 5% without an artist before asking Apple, and a read through the changed names to catch wrong ones.
- Play a K-Pop, a J-Pop and an Anime Openings game.

## Approaches

- **A. Ask Apple from the browser during the game. Picked.** Works for any playlist, no upkeep, and each player has their own limit. Costs: some names miss out when the limit is reached.
- **B. Prepare the presets' names in the repo.** Instant and correctable by hand, but no help for pasted playlists, and out of date whenever a preset changes.
- **C. Ask through our server and share the answers.** Fewer calls for popular songs, but all players share one limit, and there is a server part to maintain.

## Not included

- Swapped titles ("Stay - The Kid LAROI") are still read as artist then song, unless the channel is the artist's.
- Old cartoon and anime openings often have no artist at all. They keep a cleaned title. When the title says who sings, the show moves to the small line.
- No list of names corrected by hand. It can be added later if some presets still look wrong.

## Known risks

- Apple's terms forbid using its previews and artwork for entertainment. We only use names, which looks like a grey area.
- Names of the songs we ask about are sent to Apple from the player's browser.
