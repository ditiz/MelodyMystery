# Melody Mystery

Guess the song from a YouTube playlist. Pick a preset or paste any public
playlist link: each round plays an extract, you choose between four titles, and
the faster you answer the more points you get.

Live at [melody-mystery.vercel.app](https://melody-mystery.vercel.app).

## Development

Needs [Bun](https://bun.com) and Node.js 22.12 or later. There is no API key or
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

- `lib/youtube-player.ts` wraps the YouTube iframe player. The playlist is only
  used to list video ids (200 at most, a YouTube limit); after that each song is
  loaded by id, so YouTube never moves to another song on its own.
- `lib/youtube-titles.ts` reads titles from YouTube's oEmbed endpoint.
- `lib/quizz.ts` holds the rules: choices, where a song starts, score.
- `hooks/useQuizz.ts` runs a game and skips the videos YouTube refuses to embed.

YouTube sends no more than the first minute of a video to automated browsers.
Songs that start later stall there, then restart near the beginning.
