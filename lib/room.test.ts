import { describe, expect, test } from "bun:test";
import {
	backToLobby,
	changePlaylist,
	changeSpeakers,
	cleanName,
	endGame,
	isProfile,
	isRoomAnswer,
	leaveGame,
	MAX_NAME,
	MAX_PLAYERS,
	nextRound,
	openGame,
	type RoomGame,
	rankPlayers,
	seatPlayer,
	showAnswer,
	startGame,
	startRound,
	takeAnswer,
	waitedFor,
} from "./room";

const HOST = { id: "host", name: "Mathieu" };
const PLAYLIST = { source: "deezer", id: "1", name: "80s Hits" } as const;
const lobby = () => openGame(HOST, "host", PLAYLIST);
/** With Mathieu, Léa and Tom. */
const full = () => seatPlayer(seatPlayer(lobby(), "1", "Léa"), "2", "Tom");
const namesOf = (players: { name: string }[]) => players.map((p) => p.name);
const playerOf = (game: RoomGame, id: string) =>
	game.players.find((player) => player.id === id);

const choiceOf = (id: string) => ({
	id,
	name: {
		artist: `Artist ${id}`,
		song: `Song ${id}`,
		note: "",
		noise: "",
		original: "",
	},
});
const CHOICES = ["a", "b", "c", "d"].map(choiceOf);
const guessing = (game = startGame(full(), 2), roundId = "r1") =>
	startRound(game, { roundId, choices: CHOICES, song: null });
const answerOf = (choiceId: string, elapsedMs: number, roundId = "r1") => ({
	roundId,
	choiceId,
	elapsedMs,
});

describe("cleanName", () => {
	test("removes the spaces around and joins those inside", () => {
		expect(cleanName("  Jean   Michel ")).toBe("Jean Michel");
	});

	test("cuts a long name", () => {
		expect(cleanName("a".repeat(50))).toBe("a".repeat(MAX_NAME));
	});

	test("does not end with a space once cut", () => {
		const name = `${"a".repeat(MAX_NAME - 1)} b`;
		expect(cleanName(name)).toBe("a".repeat(MAX_NAME - 1));
	});

	test("does not cut an emoji in half", () => {
		expect(cleanName("🎵".repeat(50))).toBe("🎵".repeat(MAX_NAME));
	});

	test("removes what changes the direction of the text around", () => {
		expect(cleanName("Jean \u202e Michel\u200f")).toBe("Jean Michel");
	});

	test("keeps the joiners that some languages and emojis need", () => {
		expect(cleanName("👨‍👩‍👧")).toBe("👨‍👩‍👧");
	});

	test.each(["\u200b", "\u3164", "\u2800", "\u200d \u0007"])(
		"has nothing left of a name that cannot be seen: %j",
		(name) => {
			expect(cleanName(name)).toBe("");
		},
	);
});

// They come from the browsers of others, who can send anything
describe("isProfile", () => {
	test("accepts a name", () => {
		expect(isProfile({ name: "Léa" })).toBe(true);
	});

	test.each([
		null,
		3,
		"Léa",
		{},
		{ name: 3 },
		{ name: "" },
		{ name: "   " },
		{ name: "a".repeat(MAX_NAME + 1) },
		{ name: "\u3164" },
		{ name: "\u202eaéL" },
	])("refuses %p", (value) => {
		expect(isProfile(value)).toBe(false);
	});
});

describe("isRoomAnswer", () => {
	test("accepts an answer", () => {
		expect(isRoomAnswer(answerOf("a", 0))).toBe(true);
	});

	test.each([
		null,
		{},
		{ roundId: "r1", choiceId: "a" },
		answerOf("a", -1),
		answerOf("a", Number.NaN),
		answerOf("a", Number.POSITIVE_INFINITY),
		answerOf("a".repeat(65), 1),
		{ ...answerOf("a", 1), choiceId: 3 },
	])("refuses %p", (value) => {
		expect(isRoomAnswer(value)).toBe(false);
	});
});

describe("the lobby", () => {
	test("opens with the host", () => {
		const game = lobby();
		expect(game.phase).toBe("lobby");
		expect(game.playlist).toEqual(PLAYLIST);
		expect(game.players).toMatchObject([{ ...HOST, points: 0 }]);
	});

	test("seats players in the order they come", () => {
		expect(namesOf(full().players)).toEqual(["Mathieu", "Léa", "Tom"]);
	});

	test("renames a player who is already there", () => {
		const game = seatPlayer(full(), "1", "Lea");
		expect(namesOf(game.players)).toEqual(["Mathieu", "Lea", "Tom"]);
	});

	test("accepts two players with the same name", () => {
		const game = seatPlayer(full(), "3", "Léa");
		expect(namesOf(game.players)).toEqual(["Mathieu", "Léa", "Tom", "Léa"]);
	});

	test("forgets those who leave", () => {
		expect(namesOf(leaveGame(full(), "1").players)).toEqual(["Mathieu", "Tom"]);
	});

	test("can change who plays the music, and the playlist", () => {
		const metal = { source: "youtube", id: "2", name: "Metal" } as const;
		expect(changeSpeakers(lobby(), "everyone").speakers).toBe("everyone");
		expect(changePlaylist(full(), metal)).toEqual({
			...full(),
			playlist: metal,
		});
	});

	// Every new value is sent to all the players
	test("stays the same value when nothing changes", () => {
		const game = full();
		expect(seatPlayer(game, "1", "Léa")).toBe(game);
		expect(leaveGame(game, "9")).toBe(game);
		expect(changeSpeakers(game, "host")).toBe(game);
	});
});

describe("a round", () => {
	test("does not give the answer away", () => {
		const game = guessing();
		expect(game).toMatchObject({ phase: "guessing", round: 1, answerId: null });
		expect(game.song).toBeNull();
	});

	test("waits for everyone who plays", () => {
		const game = takeAnswer(guessing(), "1");
		expect(namesOf(waitedFor(game))).toEqual(["Mathieu", "Tom"]);
	});

	test("does not wait for those who left", () => {
		const game = leaveGame(guessing(), "2");
		expect(namesOf(waitedFor(game))).toEqual(["Mathieu", "Léa"]);
		expect(playerOf(game, "2")).toMatchObject({ name: "Tom", isAway: true });
	});

	test("lets those who arrive watch until the next one", () => {
		const game = seatPlayer(guessing(), "3", "Zoé");
		expect(playerOf(game, "3")?.isWatching).toBe(true);
		expect(namesOf(waitedFor(game))).not.toContain("Zoé");
		expect(takeAnswer(game, "3")).toBe(game);

		const next = nextRound(showAnswer(game, "a", {}));
		expect(playerOf(next, "3")?.isWatching).toBe(false);
	});

	test("also lets those watch who arrive once the answer is shown", () => {
		const shown = showAnswer(guessing(), "a", {});
		const game = seatPlayer(shown, "3", "Zoé");
		expect(playerOf(game, "3")?.isWatching).toBe(true);
	});

	// A phone that slept, or a page reloaded
	test("waits again for those who come back", () => {
		const game = seatPlayer(leaveGame(guessing(), "1"), "1", "Léa");
		expect(namesOf(waitedFor(game))).toContain("Léa");
	});

	test("takes one answer from each", () => {
		const game = takeAnswer(guessing(), "1");
		expect(takeAnswer(game, "1")).toBe(game);
		expect(takeAnswer(game, "9")).toBe(game);
	});

	test("gives points to those who are right, as in a solo game", () => {
		const game = showAnswer(guessing(), "b", {
			host: answerOf("b", 10_000),
			"1": answerOf("a", 1_000),
		});
		expect(game).toMatchObject({ phase: "answered", answerId: "b" });
		expect(playerOf(game, "host")).toMatchObject({
			points: 90,
			nbFound: 1,
			last: { choiceId: "b", points: 90 },
		});
		expect(playerOf(game, "1")).toMatchObject({
			points: 0,
			nbFound: 0,
			last: { choiceId: "a", points: 0 },
		});
		expect(playerOf(game, "2")).toMatchObject({ points: 0, last: null });
	});

	test("adds up the points, and forgets the last answers", () => {
		const first = showAnswer(guessing(), "b", { "1": answerOf("b", 20_000) });
		const searching = nextRound(first);
		expect(searching).toMatchObject({ phase: "searching", round: 2 });
		expect(searching.choices).toEqual([]);
		expect(playerOf(searching, "1")).toMatchObject({
			points: 80,
			last: null,
			hasAnswered: false,
		});

		const second = showAnswer(guessing(searching, "r2"), "a", {
			"1": answerOf("a", 30_000, "r2"),
		});
		expect(playerOf(second, "1")).toMatchObject({ points: 150, nbFound: 2 });
	});

	test("fits in what Trystero can send", () => {
		let game = guessing(startGame(lobby(), 20));
		for (let i = 1; i < MAX_PLAYERS; i++) {
			game = seatPlayer(game, `${i}`.repeat(22), "é".repeat(MAX_NAME));
		}
		const long = "é".repeat(100);
		const name = {
			artist: long,
			song: long,
			note: long,
			noise: long,
			original: long,
		};
		game = { ...game, choices: CHOICES.map((c) => ({ ...c, name })) };
		const bytes = new TextEncoder().encode(JSON.stringify(game)).length;
		expect(bytes).toBeLessThan(16_384 / 2);
	});
});

describe("game after game", () => {
	const over = () =>
		endGame(showAnswer(guessing(), "b", { "1": answerOf("b", 0) }));

	test("keeps the scoreboard at the end, even of those who leave", () => {
		const game = leaveGame(over(), "1");
		expect(game.phase).toBe("over");
		expect(playerOf(game, "1")).toMatchObject({ points: 100, isAway: true });
	});

	test("has nobody left to watch at the end", () => {
		const shown = showAnswer(guessing(), "a", {});
		const game = endGame(seatPlayer(shown, "3", "Zoé"));
		expect(game.players.some((player) => player.isWatching)).toBe(false);
	});

	test("starts again from zero, with those who are still there", () => {
		const game = startGame(leaveGame(over(), "2"), 5);
		expect(game).toMatchObject({ phase: "searching", round: 1, nbRound: 5 });
		expect(namesOf(game.players)).toEqual(["Mathieu", "Léa"]);
		expect(playerOf(game, "1")).toMatchObject({ points: 0, nbFound: 0 });
	});

	test("can go back to the lobby at any time", () => {
		const game = backToLobby(leaveGame(guessing(), "2"));
		expect(game).toMatchObject({ phase: "lobby", choices: [], roundId: null });
		expect(namesOf(game.players)).toEqual(["Mathieu", "Léa"]);
	});
});

describe("rankPlayers", () => {
	test("puts the best first, and equals on the same rank", () => {
		const game = showAnswer(
			guessing(seatPlayer(startGame(full(), 1), "3", "Zoé")),
			"a",
			{
				"1": answerOf("a", 5_000),
				"2": answerOf("a", 1_000),
				"3": answerOf("a", 5_000),
			},
		);
		expect(rankPlayers(game).map(({ rank, name }) => [rank, name])).toEqual([
			[1, "Tom"],
			[2, "Léa"],
			[2, "Zoé"],
			[4, "Mathieu"],
		]);
	});
});
