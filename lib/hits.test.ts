import { describe, expect, test } from "bun:test";
import { pickHits, readNbHits } from "./hits";

describe("readNbHits", () => {
	test("reads what the game asks for", () => {
		expect(readNbHits("25")).toBe(25);
		expect(readNbHits("0")).toBe(0);
	});

	test.each([null, "", "abc", "-5", "2.5", "999"])(
		"gives as many as possible for %p",
		(text) => {
			expect(readNbHits(text)).toBe(40);
		},
	);
});

describe("pickHits", () => {
	const idsFrom = (start: number, end: number) =>
		Array.from({ length: end - start }, (_, i) => `v${start + i}`);
	const playlist = idsFrom(0, 50);

	test("gives the most viewed first, whatever the order of the playlist", () => {
		const hits = idsFrom(0, 12).reverse();
		expect(pickHits(playlist, hits, 25)).toEqual(hits);
	});

	test("ignores the videos that left the playlist", () => {
		const hits = ["gone", ...idsFrom(0, 12)];
		expect(pickHits(playlist, hits, 25)).toEqual(idsFrom(0, 12));
	});

	test("gives no more than asked", () => {
		expect(pickHits(playlist, idsFrom(0, 40), 25)).toEqual(idsFrom(0, 25));
	});

	test("leaves the playlist alone with too few hits, or none", () => {
		expect(pickHits(playlist, idsFrom(0, 9), 25)).toEqual(playlist);
		expect(pickHits(playlist, undefined, 25)).toEqual(playlist);
	});
});
