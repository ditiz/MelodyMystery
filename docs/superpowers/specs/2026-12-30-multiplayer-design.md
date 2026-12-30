# Multiplayer: a blind test with friends

Status: approved on 2026-12-30, built the same day. Size: project, built in three steps. Words are defined in `CONTEXT.md`. Three are new: Room, Host, Scoreboard. "Guest" already means a featured artist there, so a player who joins is never called a guest.

## Why

A blind test is better against friends. Today "Copy game link" only shares the playlist: each player gets other songs, and nobody sees the points of the others. The game must become live between browsers, with nothing to run: no server of ours, no database, no account, no key, like the rest of the project.

## Goals

- The players of a room hear the same song, choose among the same four answers, and see a scoreboard after each round.
- It works in the same room, with one device playing the music, and apart, with every device playing it.
- Nothing to run, pay or sign up for.
- A player who does not answer, leaves or loses the connection never blocks the others.
- A solo game does not change, and does not load the code of rooms.

## What the players see

**Opening a room.** The Start screen of a blind test has a new button, "Play with friends". It asks for a name, and where everyone is:

| Where            | Who plays the music                                        |
| ---------------- | ---------------------------------------------------------- |
| In the same room | The host's device only. The others answer on their phones. |
| Each at home     | Every device.                                              |

The Start screen then shows the room:

```
 [cover]  80s Hits
          A song plays. Find its title among four, as fast as you can.

          Rounds [- 10 +]     [ In the same room | Each at home ]

          +------+  Scan, or send the link
          |  QR  |  [ Copy link ]  [ Share ]
          +------+

          Players   Mathieu (host)   Léa   Tom
          [ Start ]
```

- The link is the game link plus the room: `/quizz/<id>?room=<room>`, or `/quizz/deezer/<id>?room=<room>`. The host's address shows it too, so a reload keeps the room.
- Players appear as they join. Start works with any number of them.

**Joining.** The link opens the same screen without the settings: the playlist, "Mathieu invites you to a blind test", a name and Join. The name is remembered for the next time. Then "You are in. Mathieu starts the game", with the players.

- While the host is not reached: "Looking for the room". After 20 seconds, the reason and "Try again": the host closed the page, or one of the two networks refuses direct links.
- A ninth player is told that the room is full.

**A round.** The screen of a solo game, for everyone: the points going down and the four pillars. It also says how many have answered.

- After an answer, the chosen pillar is marked, but not right or wrong yet: "Waiting for Léa and Tom".
- Once the host has answered, they get "Show the answer". Those who have not answered miss the round.

**The answer.** Everyone sees it at the same moment: the pillars as in a solo game, the points won, and the scoreboard.

```
 1  Léa      +87   412
 2  Mathieu   +0   390
 3  Tom      +64   301
```

The host has "Next song". The others read "Mathieu starts the next song". The song goes on until then.

**The end.** The winner in large, the scoreboard, and the songs of the rounds that this device has seen. The host has "Play again", which starts the next game at once with the same players, "Change playlist", which keeps the room, and "Back to the room". The others have "Leave". It goes on until they quit.

**Each at home.** A round starts on each device when its own sound starts, and so does its count of points.

- Join is the tap that lets a device start the next songs by itself: Safari only allows it once a tap has reached the player (`unlock()`).
- The browser still refuses, or nothing is heard after 4 seconds: a "Listen" button. The count starts once the song plays.
- The song does not play on this device: the round goes on without sound, and says so.

## Rules

- The host's browser decides everything: the song, the four answers, the points, when a round ends. The others only send their name and their answers.
- Points are those of a solo game: 100, minus one per second. Each device counts from the start of its own round and sends the time with the answer.
- A round ends when every player present has answered, or when the host shows the answer. There is no time limit.
- A player who arrives during a round watches it and plays from the next one. Those who were already in the game, with the same browser, keep their points and can still answer after a reload.
- A player who leaves stays on the scoreboard, marked as away, and is not waited for.
- When the host cannot be reached (page closed, reload, lost connection), the others keep their screen with a message. A lost connection that comes back changes nothing. A reload of the host's page ends the game but not the room: everyone is back in the room, and the same link works.
- 8 players at most.
- Only the host asks for the names of songs: Apple's limit is per player.
- Deezer's logo shows on every device of a room that plays Deezer.

## Approaches

1. **Trystero, with its own synced state and its verified host.** Chosen. Browsers meet through public Nostr relays, with no account and no key, then talk directly (WebRTC). Trystero keeps a small state in sync, gives it to those who arrive later, and lets only the host write it. That is the "realtime database" idea, without a second system.
2. Trystero or PeerJS with messages written by hand. What was first proposed. It needs code for late arrivals, lost connections and forged messages, which approach 1 gets for free. PeerJS also depends on a single broker.
3. Another system for the state: Gun or Yjs need relays to run, and Firebase, Supabase or Vercel WebSockets with Redis need an account, a key and a store. This is where to go if direct links fail too often.

## How it is built

**Trystero 0.27.** Tried between two Node processes on one computer, not yet between phones: they met in about 2 seconds, the state reached the newcomer at once, a player who tried to write it was refused, and a host who left and came back with the same link was the host again.

- The host opens the room with `roles({ selfAsAdmin: true })`. Its id then ends with the host's user id, so every browser knows who the host is from the link alone, and checks it. The others join that id with `roles()`. `appId` is `melody-mystery.vercel.app/rooms/2`, with a number that changes with the shape of the game, and `maxUsers` is 8.
- `game` (`makeState`): written by the host only, read by all. It holds the phase (room, looking for a song, round, answer, end), where the music plays, the round and the number of rounds, the four choices, the answer once it is shown, the name of the playlist, and for each player: name, points, songs found, answered or not, away or not, last answer and its points. In "Each at home", also what to play. It must stay small: 16 KiB at most.
- `player` and `answer` (`makeUserState`): written by each player for themselves. A name, and `{ roundId, choiceId, elapsedMs }`: the id is never used twice in a room, or an answer from the game before could count. An answer counts once, for the round being played.
- The others only show what `game` says. A link that fails between two of them changes nothing: only the link to the host matters.
- The browser keeps the user id (IndexedDB), so a player who reloads is the same player.
- Trystero is only loaded when a room is opened or joined: about 50 kB compressed.

**Changes in the code.**

- `lib/room.ts` (new): the rules, as pure functions on the `game` value. Seat a player, mark one away, start a round, take an answer, show the answer, rank. With tests.
- A module that opens or joins the Trystero room, and hooks for the host and for the others (new).
- `hooks/useQuizz.ts`: finding the next song that plays, with its choices, is shared with the host of a room. The rest of a solo game stays as it is.
- `lib/song-player.ts`: `play` takes the second to start at, and tells the one it started at. In "Each at home" the others get their player as a solo game does, playlist included: on YouTube `unlock()` starts on it. They play the host's song at the host's second. A Deezer preview always starts at 0.
- `features/music-quizz/answers.tsx` and `readout.tsx`: a pillar can be chosen without being right or wrong yet.
- `features/room/` (new): the room on the Start screen, who has answered, the scoreboard, the end.
- `features/music-quizz/music-quizz.tsx`: with `?room=` in the address, the page is a room.
- The screen stays awake during a game, where the browser allows it.
- New dependencies: `trystero`, and a small library for the QR code.
- `CONTEXT.md` (Room, Host, Scoreboard), `CLAUDE.md`, `README.md`.

**Order.**

1. The room: open, join, names, leave, come back.
2. A game in the same room.
3. Each at home.

The work was to stop after step 1 for a trial on real phones. Mathieu asked for whole games in production instead: all three steps were built in one go.

**Left to the builder:** the look of the room and of the scoreboard, from the existing pieces (pillars, lettering, round bars), the wording of the messages, the names of files and types, and how the hooks are split.

## Limits

- Trystero's guide says that 10 to 15% of connections cannot be direct: strict company or school networks, some mobile networks, some VPNs. Those players cannot join. This version has no relay for them.
- The public relays are run by volunteers and come and go. The game uses eight at once: of the five Trystero takes by itself, two were down on 2026-12-30.
- Coming back to a room, or "Try again", reloads the page. Relays repeat the last seconds to the same page, which then answers old calls and gets in 15 seconds later or more. Players press Join again.
- Nobody gets in while the host's page is asleep: a phone stops it as soon as the host goes to another app.
- Two devices whose clocks differ by more than 10 seconds do not understand each other. The player is told.
- Rooms need HTTPS: production or `localhost`, not an address like `192.168.1.20`. To be two players on one computer, one must be in a private window.
- Browsers are linked directly, so each player's IP address can be seen by the others, as in any peer-to-peer game.
- Nothing stops a player who opens the developer tools from reading the id of the song or from sending a perfect time.
- In "Each at home" the host hears the song a few seconds before the others, the time it takes them to load it. The points are still fair, since each device counts from its own start.

## Checks

- Unit tests for the rules of a room and for the links.
- In two browsers on one computer: full games in both ways of playing, on YouTube and on Deezer. Join during a round, leave, come back, reload on each side, show the answer early, play again.
- On real phones, an iPhone and an Android, on Wi-Fi and on mobile data, in production: how long joining takes, sound that starts without a tap, the screen staying awake.
- A solo blind test and a battle, since they share code. The size of the page of a solo game.

## Not included

Battles with friends. A relay for the networks that refuse direct links (TURN). Going on with a game after the host reloads: the points survive in the room, so it can come later. Teams, chat, watching without playing, public rooms. More than 8 players. Protection against cheating.

## Who decided what

Mathieu: a live game between browsers (WebRTC), nothing to run and no separate database, no test page first.

Calls made while writing this, each one open to change:

1. Both ways of playing, chosen by the host when opening the room. "In the same room" is built first.
2. Trystero's own state, not messages written by hand. This changes what was said before, in the direction of the "realtime database" idea.
3. The answer shows for everyone at once, not for each player as they answer.
4. The host sets the pace. No time limit, but "Show the answer".
5. 8 players at most.
6. A QR code, a link to copy and the share sheet of the phone.
7. A name typed once and remembered.
8. A reload of the host's page ends the game, not the room.
9. Blind tests only.
10. Arriving during a round means watching it.
11. ~~One stop after step 1 for a trial on phones, and the button hidden until step 3 is done.~~ Mathieu: no stop, and several games in a row in the same room, until the players quit.
12. The playlist can change without leaving the room, which was first left out: a new link after each game would end the evening.
