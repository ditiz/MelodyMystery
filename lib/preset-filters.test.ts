import { expect, test } from "bun:test";
import { filterBy, NO_FILTERS, searchFor } from "./preset-filters";

const ROCK_80S = { query: "", style: "rock", decade: 1980 } as const;

test("a search looks everywhere, whatever was filtered before", () => {
	expect(searchFor("nirvana")).toEqual({ ...NO_FILTERS, query: "nirvana" });
	expect(searchFor("")).toEqual(NO_FILTERS);
});

test("a filter takes the place of the search", () => {
	expect(filterBy(searchFor("nirvana"), { style: "rock" })).toEqual({
		query: "",
		style: "rock",
		decade: null,
	});
});

test("a style and a decade go together", () => {
	expect(filterBy(ROCK_80S, { decade: 1990 })).toEqual({
		...ROCK_80S,
		decade: 1990,
	});
	expect(filterBy(ROCK_80S, { style: null })).toEqual({
		...ROCK_80S,
		style: null,
	});
});
