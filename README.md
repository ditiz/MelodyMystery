# Melody Mystery

Two music games, played on a YouTube or Deezer playlist. Pick a preset or paste
any public playlist link.

- **Blind test**: each round plays an extract. Find its title among four, the
  faster the better.
- **Battle**: two artists or two songs, one choice, until your favorite is left.
  Play it as a bracket, or with the winner staying on.

A blind test can be played with friends: "Play with friends" opens a room, and
gives a link and a QR code to share. Up to 8 players hear the same songs, on one
device or each on their own, for as many games as they like.

Live at [melody-mystery.vercel.app](https://melody-mystery.vercel.app).

## Development

Needs [Bun](https://bun.com) and Node.js 24. There is no API key or
environment variable to set.

```bash
bun install
bun run dev        # http://localhost:3000
```

| Command             | What it does                      |
| ------------------- | --------------------------------- |
| `bun run build`     | Production build                  |
| `bun run start`     | Serve the production build        |
| `bun test`          | Unit tests                        |
| `bun run typecheck` | TypeScript                        |
| `bun run check`     | Biome: lint, format, sort imports |

Biome and the tests also run before each commit (lefthook).

## How the music works

`lib/song-player.ts` describes what the game needs from a music source. There are
two, chosen by the setting on the home page:

- `lib/youtube-player.ts` wraps the YouTube iframe player. The playlist is only
  used to list video ids (200 at most, a YouTube limit); after that each song is
  loaded by id, so YouTube never moves to another song on its own.
  Titles come from YouTube's oEmbed endpoint (`lib/youtube-names.ts`).
- `lib/deezer-player.ts` plays Deezer's 30 seconds previews in an audio element.
  Deezer refuses calls from browsers, so `app/api/deezer` makes them. Preview
  links last 15 minutes and are renewed during long games. Tracks without a
  preview are left out.

Our playlists made for one artist only play the hits of the artist, 25 in a blind
test and 40 in a battle (`lib/hits.ts`). Deezer gives them to the server. For
YouTube, `python3 scripts/youtube-hits.py` writes the most viewed videos in
`data/youtube-hits.json`: run it after adding such a playlist, and from time to
time to follow new songs.

The rest does not know which source is playing:

- `lib/quizz.ts` holds the rules of the blind test: choices, where a song starts,
  score. `hooks/useQuizz.ts` runs it and skips the songs that do not play.
- `lib/battle.ts` holds the rules of the battle: who competes, who meets whom.
  `hooks/useBattle.ts` runs it, and `lib/roster.ts` replaces those that do not play.

YouTube sends no more than the first minute of a video to automated browsers.
Songs that start later stall there, then restart near the beginning.

## How rooms work

There is no server: browsers meet through public Nostr relays, then talk directly
to each other (WebRTC), with [Trystero](https://github.com/dmotz/trystero). The browser of the
host leads the game (`lib/room-referee.ts`), and the others show what it sends.
The rules are in `lib/room.ts`.

- About one connection in ten cannot be direct (company networks, some mobile
  networks, some VPNs). Those players cannot join: there is no relay for them.
- Rooms need HTTPS or `localhost`. To be two players on one computer, use a
  private window for the second one.
