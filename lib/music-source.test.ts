import { describe, expect, test } from "bun:test";
import { gameLink } from "./music-source";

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
});
