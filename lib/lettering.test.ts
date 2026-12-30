import { describe, expect, test } from "bun:test";
import {
	isFullyDrawn,
	layoutLettering,
	splitName,
	type Wave,
} from "./lettering";

const flat: Wave = () => 0.5;
const slope: Wave = (x) => x;
const box = { width: 100, height: 100, gap: 1 };

describe("splitName", () => {
	test("gives each word its line, in capitals", () => {
		expect(splitName("Rock")).toEqual(["ROCK"]);
		expect(splitName("Daft Punk")).toEqual(["DAFT", "PUNK"]);
		expect(splitName("Chanson française")).toEqual(["CHANSON", "FRANÇAISE"]);
	});

	test("never makes more than three lines", () => {
		const lines = splitName("The best of my summer road trip");
		expect(lines.length).toBeLessThanOrEqual(3);
		expect(lines.join("")).toBe("THEBESTOFMYSUMMERROADTRIP");
	});

	test("cuts very long names", () => {
		const lines = splitName("Supercalifragilisticexpialidocious ".repeat(4));
		for (const line of lines) expect(line.length).toBeLessThanOrEqual(12);
	});

	test("shows a question mark when the font has none of the characters", () => {
		expect(splitName("プレイリスト")).toEqual(["?"]);
		expect(splitName("  ")).toEqual(["?"]);
	});
});

describe("layoutLettering", () => {
	test("fills the width of the box, edge to edge", () => {
		const letters = layoutLettering(["ROCK"], box, slope);
		expect(letters).toHaveLength(4);
		expect(letters[0].left).toBeCloseTo(0);
		const last = letters[3];
		expect(last.left + last.width).toBeCloseTo(100);
	});

	test("stands a single word on the bottom, at the heights of the wave", () => {
		const letters = layoutLettering(["ROCK"], box, slope);
		for (const letter of letters) expect(letter.bottom).toBe(100);
		const tops = letters.map((l) => l.top);
		expect(tops).toEqual(tops.toSorted((a, b) => b - a));
		expect(Math.min(...tops)).toBeGreaterThanOrEqual(0);
	});

	test("interlocks lines without letting letters touch", () => {
		const letters = layoutLettering(["DAFT", "PUNKS"], box, slope);
		const [above, below] = [0, 1].map((n) =>
			letters.filter((l) => l.line === n),
		);
		for (const letter of above) expect(letter.top).toBe(0);
		for (const letter of below) expect(letter.bottom).toBe(100);

		for (const a of above) {
			for (const b of below) {
				const overlap = a.left < b.left + b.width && b.left < a.left + a.width;
				if (overlap) expect(b.top - a.bottom).toBeGreaterThanOrEqual(1 - 1e-9);
			}
		}
	});

	test("leaves a hole for a space", () => {
		const letters = layoutLettering(["A B"], box, flat);
		expect(letters.map((l) => l.char)).toEqual(["A", "B"]);
		const [a, b] = letters;
		expect(b.left - a.left - a.width).toBeGreaterThan(2 * box.gap);
	});

	test("stays inside what the font can do", () => {
		for (const { wdth } of layoutLettering(["I", "MMMMMMMM"], box, flat)) {
			expect(wdth).toBeGreaterThanOrEqual(50);
			expect(wdth).toBeLessThanOrEqual(150);
		}
	});

	test("makes room for accents inside the box", () => {
		const [plain] = layoutLettering(["E"], box, flat);
		const [accented] = layoutLettering(["É"], box, flat);
		expect(accented.size).toBeLessThan(plain.size);
	});

	test("keeps the tail of a Q inside the box", () => {
		const [o] = layoutLettering(["O"], box, flat);
		const [q] = layoutLettering(["Q"], box, flat);
		expect(o.y).toBe(100);
		expect(q.y).toBeLessThan(100);
		expect(q.size).toBeLessThan(o.size);
	});
});

describe("isFullyDrawn", () => {
	test("accepts names that lose nothing", () => {
		for (const name of ["Queen", "Daft Punk", "Guns N' Roses"])
			expect(isFullyDrawn(name)).toBe(true);
	});

	test("refuses names that would be cut, glued or left out", () => {
		for (const name of [
			"Creedence Clearwater Revival Band",
			"Earth, Wind & Fire Orchestra",
			"Bring Me The Horizon",
			"Rammsteinenbergers",
			"きのこ帝国",
		])
			expect(isFullyDrawn(name)).toBe(false);
	});
});
