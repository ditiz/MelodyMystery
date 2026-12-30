import { describe, expect, test } from "bun:test";
import {
	type BattleFormat,
	battleSize,
	type Contender,
	drawContenders,
	duelAt,
	findContenders,
	rankSeats,
	stageAt,
} from "./battle";
import { nameFrom } from "./song-title";

const song = (id: string, artist: string, title: string) => ({
	id,
	name: nameFrom(artist, title),
});

/** Plays a whole battle and returns the winner of each duel. */
function playAll(
	format: BattleFormat,
	size: number,
	choose: (seats: readonly [number, number]) => number,
) {
	const winners: number[] = [];
	for (
		let duel = duelAt(format, size, winners);
		duel;
		duel = duelAt(format, size, winners)
	) {
		winners.push(choose(duel.seats));
	}
	return winners;
}

describe("findContenders", () => {
	test("gathers the songs of an artist, however the name is written", () => {
		const found = findContenders("artists", [
			song("1", "AC/DC", "Thunderstruck"),
			song("2", "Queen", "Bohemian Rhapsody"),
			song("3", "ACDC", "Back in Black"),
		]);
		expect(found).toEqual([
			{ name: "AC/DC", songIds: ["1", "3"] },
			{ name: "Queen", songIds: ["2"] },
		]);
	});

	test("leaves out songs without a known artist", () => {
		const found = findContenders("artists", [
			song("1", "", "Goof Troop theme"),
			song("2", "Various Artists", "Summer Mix"),
			song("3", "Queen", "Bohemian Rhapsody"),
		]);
		expect(found.map(({ name }) => name)).toEqual(["Queen"]);
	});

	test("keeps artists whose name has no letters", () => {
		const found = findContenders("artists", [
			song("1", "!!!", "Heart of Hearts"),
			song("2", "+/-", "Steal the Blueprints"),
		]);
		expect(found.map(({ name }) => name)).toEqual(["!!!", "+/-"]);
	});

	test("sees a video and its lyrics version as one song", () => {
		const found = findContenders("songs", [
			song("1", "Muse", "Uprising (Official Video)"),
			song("2", "Muse", "Uprising (Lyrics)"),
			song("3", "Muse", "Starlight"),
		]);
		expect(found).toEqual([
			{ name: "Uprising", songIds: ["1", "2"] },
			{ name: "Starlight", songIds: ["3"] },
		]);
	});

	test("does not mix two songs with the same title", () => {
		const found = findContenders("songs", [
			song("1", "Adele", "Hello"),
			song("2", "Lionel Richie", "Hello"),
		]);
		expect(found).toHaveLength(2);
	});
});

describe("battleSize", () => {
	test("is what was asked when the playlist allows it", () => {
		expect(battleSize("bracket", 16, 60)).toBe(16);
		expect(battleSize("winner-stays", 32, 60)).toBe(32);
	});

	test("takes the biggest bracket the playlist can fill", () => {
		expect(battleSize("bracket", 32, 24)).toBe(16);
		expect(battleSize("bracket", 16, 7)).toBe(4);
	});

	test("takes everyone when the winner stays", () => {
		expect(battleSize("winner-stays", 32, 24)).toBe(24);
		expect(battleSize("winner-stays", 8, 5)).toBe(5);
	});

	test("is zero below four", () => {
		expect(battleSize("bracket", 8, 3)).toBe(0);
		expect(battleSize("winner-stays", 8, 3)).toBe(0);
	});
});

describe("drawContenders", () => {
	const contenders: Contender[] = Array.from({ length: 20 }, (_, i) => ({
		name: String(i),
		songIds:
			i === 0 ? Array.from({ length: 30 }, (_, s) => `0-${s}`) : [`${i}`],
	}));
	const countFirst = (kind: "artists" | "songs") => {
		let count = 0;
		for (let i = 0; i < 1000; i++) {
			const { seated } = drawContenders(kind, contenders, 4);
			if (seated.includes(contenders[0])) count++;
		}
		return count;
	};

	test("seats the right number and keeps the others", () => {
		const { seated, spares } = drawContenders("artists", contenders, 8);
		expect(seated).toHaveLength(8);
		expect(new Set([...seated, ...spares]).size).toBe(20);
	});

	test("gives more chances to artists with more songs", () => {
		// 4 seats for 20: one time in five without them
		expect(countFirst("artists")).toBeGreaterThan(900);
	});

	test("gives the same chances to all songs", () => {
		const count = countFirst("songs");
		expect(count).toBeGreaterThan(120);
		expect(count).toBeLessThan(290);
	});

	test("does not always seat the favorites of the draw first", () => {
		const places = new Set<number>();
		for (let i = 0; i < 300; i++) {
			const { seated } = drawContenders("artists", contenders, 4);
			places.add(seated.indexOf(contenders[0]));
		}
		for (const place of [0, 1, 2, 3]) expect(places).toContain(place);
	});
});

describe("a bracket", () => {
	test("pairs neighbours, then the winners, in order", () => {
		expect(duelAt("bracket", 8, [])?.seats).toEqual([0, 1]);
		expect(duelAt("bracket", 8, [1])?.seats).toEqual([2, 3]);
		expect(duelAt("bracket", 8, [1, 2, 4, 7])?.seats).toEqual([1, 2]);
		expect(duelAt("bracket", 8, [1, 2, 4, 7, 2, 7])?.seats).toEqual([2, 7]);
		expect(duelAt("bracket", 8, [1, 2, 4, 7, 2, 7, 7])).toBeNull();
	});

	test("always plays the left one first", () => {
		expect(duelAt("bracket", 8, [1, 2, 4, 7])?.first).toBe(0);
	});

	test.each([4, 8, 16, 32])("of %i takes one duel less", (size) => {
		const winners = playAll("bracket", size, ([, right]) => right);
		expect(winners).toHaveLength(size - 1);
		expect(winners.at(-1)).toBe(size - 1);
	});

	test("names its stages", () => {
		expect(stageAt(32, 0)).toEqual({ name: "Last 32", duel: 1, nbDuels: 16 });
		expect(stageAt(32, 16)).toEqual({ name: "Last 16", duel: 1, nbDuels: 8 });
		expect(stageAt(8, 3)).toEqual({
			name: "Quarter-final",
			duel: 4,
			nbDuels: 4,
		});
		expect(stageAt(8, 4)).toEqual({ name: "Semi-final", duel: 1, nbDuels: 2 });
		expect(stageAt(8, 6)).toEqual({ name: "Final", duel: 1, nbDuels: 1 });
	});

	test("stays in the final once it is won", () => {
		expect(stageAt(8, 7)).toEqual({ name: "Final", duel: 1, nbDuels: 1 });
	});

	test("ranks the winner, the finalist, then the semi-finalists", () => {
		const ranks = rankSeats("bracket", 8, [1, 2, 4, 7, 2, 7, 7]);
		expect(ranks).toEqual([
			{ seat: 7, wins: 3 },
			{ seat: 2, wins: 2 },
			{ seat: 4, wins: 1 },
			{ seat: 1, wins: 1 },
		]);
	});
});

describe("when the winner stays", () => {
	test("the new one takes the side of the loser and plays first", () => {
		expect(duelAt("winner-stays", 5, [])).toEqual({ seats: [0, 1], first: 0 });
		expect(duelAt("winner-stays", 5, [1])).toEqual({ seats: [2, 1], first: 0 });
		expect(duelAt("winner-stays", 5, [1, 1])).toEqual({
			seats: [3, 1],
			first: 0,
		});
		expect(duelAt("winner-stays", 5, [1, 1, 3])).toEqual({
			seats: [3, 4],
			first: 1,
		});
		expect(duelAt("winner-stays", 5, [1, 1, 3, 3])).toBeNull();
	});

	test("everyone comes once", () => {
		const seen = new Set<number>();
		const winners = playAll("winner-stays", 24, (seats) => {
			for (const seat of seats) seen.add(seat);
			return Math.max(...seats);
		});
		expect(winners).toHaveLength(23);
		expect(seen.size).toBe(24);
	});

	test("ranks the winner first, even with fewer duels won", () => {
		// 0 wins three times, then 4 beats it, then 5 beats 4
		const ranks = rankSeats("winner-stays", 6, [0, 0, 0, 4, 5]);
		expect(ranks).toEqual([
			{ seat: 5, wins: 1 },
			{ seat: 0, wins: 3 },
			{ seat: 4, wins: 1 },
		]);
	});

	test("shows four at most", () => {
		const winners = playAll("winner-stays", 16, (seats) => Math.max(...seats));
		expect(rankSeats("winner-stays", 16, winners)).toHaveLength(4);
	});
});
