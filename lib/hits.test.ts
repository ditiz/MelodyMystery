import { describe, expect, test } from "bun:test";
import { readNbHits } from "./hits";

describe("readNbHits", () => {
	test("reads what the game asks for", () => {
		expect(readNbHits("25")).toBe(25);
	});

	test.each([null, "", "abc", "-5", "0", "2.5", "999"])(
		"gives as many as possible for %p",
		(text) => {
			expect(readNbHits(text)).toBe(40);
		},
	);
});
