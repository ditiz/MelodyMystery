import { describe, expect, test } from "bun:test";
import {
	changeSpeakers,
	cleanName,
	isProfile,
	MAX_NAME,
	openGame,
	removePlayer,
	seatPlayer,
} from "./room";

const HOST = { id: "host", name: "Mathieu" };
const lobby = () => openGame(HOST, "host", "80s Hits");
const namesOf = ({ players }: ReturnType<typeof lobby>) =>
	players.map(({ name }) => name);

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

describe("the lobby", () => {
	test("opens with the host", () => {
		expect(lobby()).toEqual({
			speakers: "host",
			playlistName: "80s Hits",
			players: [HOST],
		});
	});

	test("seats players in the order they come", () => {
		const game = seatPlayer(seatPlayer(lobby(), "1", "Léa"), "2", "Tom");
		expect(namesOf(game)).toEqual(["Mathieu", "Léa", "Tom"]);
	});

	test("renames a player who is already there", () => {
		const game = seatPlayer(seatPlayer(lobby(), "1", "Léa"), "1", "Lea");
		expect(namesOf(game)).toEqual(["Mathieu", "Lea"]);
	});

	test("accepts two players with the same name", () => {
		const game = seatPlayer(seatPlayer(lobby(), "1", "Léa"), "2", "Léa");
		expect(namesOf(game)).toEqual(["Mathieu", "Léa", "Léa"]);
	});

	test("forgets those who leave", () => {
		const game = seatPlayer(seatPlayer(lobby(), "1", "Léa"), "2", "Tom");
		expect(namesOf(removePlayer(game, "1"))).toEqual(["Mathieu", "Tom"]);
	});

	test("can change who plays the music", () => {
		expect(changeSpeakers(lobby(), "everyone").speakers).toBe("everyone");
	});

	// Every new value is sent to all the players
	test("stays the same value when nothing changes", () => {
		const game = seatPlayer(lobby(), "1", "Léa");
		expect(seatPlayer(game, "1", "Léa")).toBe(game);
		expect(removePlayer(game, "2")).toBe(game);
		expect(changeSpeakers(game, "host")).toBe(game);
	});
});
