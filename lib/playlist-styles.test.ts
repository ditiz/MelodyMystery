import { describe, expect, test } from "bun:test";
import { decadeLabel, decadesIn, isIn, type Style } from "./playlist-styles";

describe("decadesIn", () => {
	test("reads short and long names", () => {
		expect(decadesIn("80s Metal")).toEqual([1980]);
		expect(decadesIn("The biggest hits of the 1950s")).toEqual([1950]);
		expect(decadesIn("2000s Rap")).toEqual([2000]);
		expect(decadesIn("10s Dance")).toEqual([2010]);
	});

	test("gives each decade once", () => {
		expect(decadesIn("90s Rock: the 1990s and early 2000s")).toEqual([
			1990, 2000,
		]);
	});

	test("is not fooled by other numbers", () => {
		expect(decadesIn("The 100 best songs of 2024, since 1956")).toEqual([]);
	});
});

test("isIn needs the style and the decade", () => {
	const styles: Style[] = ["rap", "french"];
	const preset = { name: "90s French Rap", description: "", styles };
	expect(isIn(preset, null, null)).toBe(true);
	expect(isIn(preset, "french", 1990)).toBe(true);
	expect(isIn(preset, "french", 1980)).toBe(false);
	expect(isIn(preset, "rock", 1990)).toBe(false);
});

test("decadeLabel says decades like people do", () => {
	expect([1950, 1990, 2000, 2010].map(decadeLabel)).toEqual([
		"50s",
		"90s",
		"2000s",
		"2010s",
	]);
});
