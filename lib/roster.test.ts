import { describe, expect, test } from "bun:test";
import type { Contender } from "./battle";
import { createRoster } from "./roster";

const contender = (name: string, ...songIds: string[]): Contender => ({
	name,
	songIds: songIds.length ? songIds : [`${name}1`],
});

/** A source that refuses some songs, and remembers what it was asked. */
function createSource(...refused: string[]) {
	const asked: string[] = [];
	const canPlay = async (id: string) => {
		asked.push(id);
		return !refused.includes(id);
	};
	return { asked, canPlay };
}

describe("a seat", () => {
	test("goes to its contender when a song of theirs plays", async () => {
		const { canPlay } = createSource("a1");
		const roster = createRoster({
			seated: [contender("a", "a1", "a2")],
			spares: [contender("b")],
			canPlay,
			changesSong: true,
		});
		expect(await roster.sit(0)).toEqual({
			contender: contender("a", "a1", "a2"),
			songId: "a2",
		});
	});

	test("goes to someone else when none of them plays", async () => {
		const { canPlay } = createSource("a1", "b1");
		const roster = createRoster({
			seated: [contender("a")],
			spares: [contender("b"), contender("c")],
			canPlay,
			changesSong: true,
		});
		expect((await roster.sit(0)).contender.name).toBe("c");
	});

	test("never gives the same spare twice", async () => {
		const { canPlay } = createSource("a1", "b1");
		const roster = createRoster({
			seated: [contender("a"), contender("b")],
			spares: [contender("c"), contender("d")],
			canPlay,
			changesSong: true,
		});
		const seats = await Promise.all([roster.sit(0), roster.sit(1)]);
		expect(seats.map((seat) => seat.contender.name).sort()).toEqual(["c", "d"]);
	});

	test("keeps its contender, without music, when nobody is left", async () => {
		const { canPlay } = createSource("a1", "b1");
		const roster = createRoster({
			seated: [contender("a")],
			spares: [contender("b")],
			canPlay,
			changesSong: true,
		});
		expect(await roster.sit(0)).toEqual({
			contender: contender("a"),
			songId: null,
		});
		expect(await roster.songFor(0, 2)).toBeNull();
	});

	test("does not change once someone sits there", async () => {
		const { asked, canPlay } = createSource();
		const roster = createRoster({
			seated: [contender("a")],
			spares: [],
			canPlay,
			changesSong: true,
		});
		await roster.sit(0);
		await roster.sit(0);
		expect(asked).toEqual(["a1"]);
	});

	test("does not try all the songs of an artist nobody can play", async () => {
		const songs = Array.from({ length: 40 }, (_, i) => `a${i}`);
		const { asked, canPlay } = createSource(...songs);
		const roster = createRoster({
			seated: [contender("a", ...songs)],
			spares: [contender("b")],
			canPlay,
			changesSong: true,
		});
		expect((await roster.sit(0)).contender.name).toBe("b");
		expect(asked.length).toBeLessThan(10);
	});
});

describe("coming back", () => {
	const seated = [contender("a", "a1", "a2", "a3")];

	test("plays another song each time, then starts over", async () => {
		const { canPlay } = createSource();
		const roster = createRoster({
			seated,
			spares: [],
			canPlay,
			changesSong: true,
		});
		const songs = [0, 1, 2, 3].map((nbWins) => roster.songFor(0, nbWins));
		expect(await Promise.all(songs)).toEqual(["a1", "a2", "a3", "a1"]);
	});

	test("plays the first song again when the next one is refused", async () => {
		const { canPlay } = createSource("a2");
		const roster = createRoster({
			seated,
			spares: [],
			canPlay,
			changesSong: true,
		});
		expect(await roster.songFor(0, 1)).toBe("a1");
	});

	test("keeps the same version of a song", async () => {
		const { canPlay } = createSource();
		const roster = createRoster({
			seated,
			spares: [],
			canPlay,
			changesSong: false,
		});
		expect(await roster.songFor(0, 1)).toBe("a1");
	});
});
