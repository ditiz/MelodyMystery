import { expect, test } from "bun:test";
import { parseHistory, serializeHistory } from "./playlist-history";

test("reads the format already saved in people's browsers", () => {
	expect(parseHistory(";Metal:PL1;Custom Playlist:PL2")).toEqual([
		{ id: "PL1", name: "Metal" },
		{ id: "PL2", name: "Custom Playlist" },
	]);
});

test("keeps names containing separators usable", () => {
	const saved = serializeHistory([{ id: "PL1", name: "Rock: 80s; live" }]);
	expect(parseHistory(saved)).toEqual([{ id: "PL1", name: "Rock: 80s, live" }]);
});

test("lists a replayed playlist once, as the most recent", () => {
	expect(parseHistory("A:PL1;B:PL2;A2:PL1").map((e) => e.name)).toEqual([
		"B",
		"A2",
	]);
});

test("ignores empty storage", () => {
	expect(parseHistory("")).toEqual([]);
});
