import { describe, expect, test } from "bun:test";
import { gameLink, gamePath } from "./music-source";

const ORIGIN = "https://melody-mystery.vercel.app";

describe("gameLink", () => {
	test("keeps YouTube links without a prefix, as they were always shared", () => {
		expect(gameLink({ source: "youtube", id: "PLabc_-123456" }, ORIGIN)).toBe(
			`${ORIGIN}/quizz/PLabc_-123456`,
		);
	});

	test("says when the playlist is a Deezer one", () => {
		expect(gameLink({ source: "deezer", id: "1306931615" }, ORIGIN)).toBe(
			`${ORIGIN}/quizz/deezer/1306931615`,
		);
	});

	test("opens the same kind of battle", () => {
		expect(
			gameLink({ source: "deezer", id: "1306931615" }, ORIGIN, "songs"),
		).toBe(`${ORIGIN}/battle/songs/deezer/1306931615`);
	});
});

describe("gamePath", () => {
	const playlist = { source: "youtube", id: "PLabc_-123456" } as const;

	test("is a blind test unless a battle is asked", () => {
		expect(gamePath(playlist)).toBe("/quizz/PLabc_-123456");
	});

	test("names the source of every battle", () => {
		expect(gamePath(playlist, "artists")).toBe(
			"/battle/artists/youtube/PLabc_-123456",
		);
	});
});
