# Hits in one-artist playlists

Status: approved on 2026-12-30. Size: small change.

## Why

A blind test on one artist is too hard, and frustrating. On the live site, only about 28% of the songs in the 35 Deezer artist presets are among the 20 most popular of their artist: 3 rounds in 10. Many of the biggest hits are not in these playlists at all: no "Shape of You" for Ed Sheeran, no "Blinding Lights" for The Weeknd, no "One More Time" for Daft Punk. On YouTube the hits are mostly there, lost among live versions and rare songs.

## What changes for the player

- A blind test on an artist preset only plays the 25 most popular songs of the artist. The wrong answers come from the same 25.
- A song battle on an artist preset uses the 40 most popular, so that a battle of 32 still works.
- Nothing new on screen, no new setting. Links already shared keep working, and get the hits too.
- Playlists with various artists, and those pasted by players, do not change.

## Where the hits come from

**Deezer.** Each artist preset gets the id of its artist. The server asks Deezer for the 100 top songs of this artist instead of the playlist, then:

- keeps those with a preview where the server is,
- keeps one version of each song, the most popular,
- leaves out Christmas songs, recognized by their title: they rise to the top every December,
- keeps the first 40.

If Deezer fails to answer, or fewer than 10 songs are left, the playlist is used as before.

**YouTube.** It has no popularity score, but each video has a number of views. A script reads them for the 23 artist presets and writes the 40 most viewed videos of each in a file. The player keeps the videos that are in both the playlist and this file, most viewed first. If fewer than 10 are left, the whole playlist is used.

Views replace the first idea, which was to look for Deezer's hits in the titles of the videos. They are simpler and more exact: for ABBA they give Dancing Queen, Gimme! Gimme! Gimme!, Mamma Mia, Chiquitita.

**Two YouTube playlists to replace.** The Rolling Stones (no "Paint It, Black") and Taylor Swift (27 old videos, no "Cruel Summer") do not have the hits, so sorting them is not enough.

## Changes in the code

- `data/deezer-playlists.json`: `artistId` on the 35 artist presets.
- `lib/deezer-api.ts`: a function that gets the hits of an artist, with the rules above. The playlist route uses it when the id is one of an artist preset. `lib/deezer-player.ts` does not change.
- `scripts/youtube-hits.py` (new) writes `data/youtube-hits.json` (new). About 7 minutes for 1,300 videos.
- `lib/youtube-player.ts`: keeps the hits when it loads an artist preset.
- `hooks/useQuizz.ts`: keeps the first 25 songs for an artist preset. The rule is a pure function in `lib/quizz.ts`.
- `CONTEXT.md`: the word "Hit". `CLAUDE.md`: where hits come from, and the script to run after adding an artist preset.

## Checks

- Unit tests, without network: one version per song, no Christmas song, order kept, back to the playlist when there are too few or when Deezer fails.
- A test that every artist preset has its `artistId`, or its list of videos.
- In a browser: a blind test on both sources, and a song battle of 32.
- Once deployed: count the songs of the 35 Deezer presets on the live site. Of the hits that could be checked beforehand, 456 of 494 have a preview there. Stromae is the weakest, with 8 of 18.

## What changed while building it

- The game asks for a number of hits when it loads a playlist (`?hits=25`), so the server and the YouTube player do the cutting. There is no rule in `lib/quizz.ts` for it, and `lib/deezer-player.ts` changes: it also remembers the songs of the game when the hits change on the way.
- The four choices no longer need four different artists on an artist preset. Guest songs filled every wrong answer, and the only one named after the artist was the right one.
- When the last songs of the list refuse to play, the game goes around again. It used to stop there, which a list of 25 makes likely on YouTube.
- Two versions of a song, or a medley of songs that are there ("Around the World / Harder, Better, Faster, Stronger"), made two answers right. They are left out, on YouTube too. There, medleys are only used to fill a big battle.
- `?hits=0` gives the playlist of an artist preset as it is. The player uses it to renew the links of a game that started without the hits.
- YouTube takes the script for a robot now and then. It asks again until every video has answered, so it can take a few minutes.

## Approaches

- **A. Play the top songs of the artist. Picked.** The only one that brings back the missing hits, and it stays up to date by itself on Deezer. Costs: a script to run from time to time for YouTube.
- **B. Favor popular songs in the current playlists.** Smaller, and works for pasted Deezer playlists, but the missing hits stay missing.
- **C. Find better playlists by hand.** No code, but slow, and they can lose their hits again.

A "Hits / Everything" switch was also considered. Hits only was picked: nothing to understand, nothing to choose.

## Known limits

- With 25 songs, someone who plays the same artist again hears the same songs sooner.
- Songs where the artist is a guest stay. Leaving them out would lose real hits, such as "This Is What You Came For" for Rihanna, "À nos actes manqués" for Goldman, and most film songs of the Indian singers. They show the name of the main artist.
- New videos on YouTube are ignored until the script runs again.
