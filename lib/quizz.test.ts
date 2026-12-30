import { describe, expect, test } from "bun:test";
import {
	buildChoices,
	hasEnoughLeft,
	pickStart,
	scoreFor,
	shuffle,
	stepRounds,
} from "./quizz";
import { nameFrom } from "./song-title";

const ids = ["a", "b", "c", "d", "e", "f"];
const nameOf = async (id: string) => nameFrom("Artist", `Song ${id}`);
const repeat = (fn: () => void) => {
	for (let i = 0; i < 300; i++) fn();
};

test("shuffle keeps every item and leaves the input alone", () => {
	const input = [...ids];
	expect(shuffle(input).toSorted()).toEqual(ids);
	expect(input).toEqual(ids);
});

describe("pickStart", () => {
	test("skips the intro of a normal song", () => {
		repeat(() => {
			const start = pickStart(240);
			expect(start).toBeGreaterThanOrEqual(45);
			expect(start).toBeLessThanOrEqual(90);
		});
	});

	test("always leaves 30s of a 90s anime opening", () => {
		repeat(() => expect(hasEnoughLeft(pickStart(90), 90)).toBe(true));
	});

	test("starts at zero when the video is shorter than a clip", () => {
		expect(pickStart(20)).toBe(0);
	});
});

test("scoreFor loses one point per second and never goes negative", () => {
	expect(scoreFor(0)).toBe(100);
	expect(scoreFor(12_000)).toBe(88);
	expect(scoreFor(500_000)).toBe(0);
});

test("stepRounds goes from one multiple of 5 to the next", () => {
	expect(stepRounds(10, 1)).toBe(15);
	expect(stepRounds(10, -1)).toBe(5);
	expect(stepRounds(12, 1)).toBe(15);
	expect(stepRounds(12, -1)).toBe(10);
	expect(stepRounds(5, -1)).toBe(1);
	expect(stepRounds(1, -1)).toBe(1);
	expect(stepRounds(1, 1)).toBe(5);
});

describe("buildChoices", () => {
	test("returns four different songs including the answer", async () => {
		const choices = await buildChoices("a", ids, nameOf);
		expect(choices).toHaveLength(4);
		expect(new Set(choices?.map((c) => c.id)).size).toBe(4);
		expect(choices).toContainEqual({ id: "a", name: await nameOf("a") });
	});

	test("passes over songs without a name", async () => {
		const choices = await buildChoices("a", ids, async (id) =>
			id === "b" || id === "c" ? null : nameOf(id),
		);
		expect(choices?.map((c) => c.id).toSorted()).toEqual(["a", "d", "e", "f"]);
	});

	test("never shows the same name twice", async () => {
		const choices = await buildChoices("a", ids, async (id) =>
			id === "b" ? nameFrom("ARTIST", "Song A") : nameOf(id),
		);
		expect(new Set(choices?.map((c) => c.name.song)).size).toBe(4);
		expect(choices?.some((c) => c.id === "b")).toBe(false);
	});

	test("shows what YouTube adds only to tell two songs apart", async () => {
		const names: Record<string, string> = {
			a: "Numb (Official Video)",
			b: "Numb (Lyrics)",
			c: "Faint (Official Video)",
			d: "Papercut (Live) [HD]",
		};
		const choices = await buildChoices("a", Object.keys(names), async (id) =>
			nameFrom("Linkin Park", names[id]),
		);
		const notes = choices?.map((c) => [c.id, c.name.note]) ?? [];
		expect(Object.fromEntries(notes)).toEqual({
			a: "(Official Video)",
			b: "(Lyrics)",
			c: "",
			d: "(Live)",
		});
	});

	test("gives up when the playlist is too small or the answer has no name", async () => {
		expect(await buildChoices("a", ["a", "b", "c"], nameOf)).toBeNull();
		expect(await buildChoices("a", ids, async () => null)).toBeNull();
	});
});
