import { expect, test } from "bun:test";
import { parseHistory, serializeHistory } from "./playlist-history";

test("reads the format already saved in people's browsers", () => {
	expect(parseHistory(";Metal:PL1;Custom Playlist:PL2")).toEqual([
		{ source: "youtube", id: "PL1", name: "Metal" },
		{ source: "youtube", id: "PL2", name: "Custom Playlist" },
	]);
});

test("remembers where a playlist comes from", () => {
	const entries = [
		{ source: "youtube", id: "PL1", name: "Metal" },
		{ source: "deezer", id: "1306931615", name: "Rock" },
	] as const;
	expect(parseHistory(serializeHistory([...entries]))).toEqual([...entries]);
});

test("keeps names containing separators usable", () => {
	const saved = serializeHistory([
		{ source: "youtube", id: "PL1", name: "Rock: 80s; live" },
	]);
	expect(parseHistory(saved)).toEqual([
		{ source: "youtube", id: "PL1", name: "Rock: 80s, live" },
	]);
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
