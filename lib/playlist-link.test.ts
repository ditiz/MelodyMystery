import { describe, expect, test } from "bun:test";
import { isDeezerShareLink, parsePlaylistLink } from "./playlist-link";

const YOUTUBE_ID = "PLG7EWwhWrY25Q7RiWjWB20aiyPszZMlk5";
const DEEZER_ID = "1306931615";

describe("YouTube", () => {
	test.each([
		YOUTUBE_ID,
		`  ${YOUTUBE_ID} `,
		`https://www.youtube.com/playlist?list=${YOUTUBE_ID}`,
		`https://www.youtube.com/playlist?list=${YOUTUBE_ID}&si=share`,
		`https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=${YOUTUBE_ID}`,
		`https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=${YOUTUBE_ID}&index=3`,
		`https://music.youtube.com/playlist?list=${YOUTUBE_ID}`,
		`https://youtu.be/dQw4w9WgXcQ?list=${YOUTUBE_ID}`,
		`youtube.com/playlist?list=${YOUTUBE_ID}`,
	])("reads %p", (input) => {
		expect(parsePlaylistLink(input, "youtube")).toEqual({
			source: "youtube",
			id: YOUTUBE_ID,
		});
	});
});

describe("Deezer", () => {
	test.each([
		DEEZER_ID,
		` ${DEEZER_ID} `,
		`https://www.deezer.com/playlist/${DEEZER_ID}`,
		`https://www.deezer.com/fr/playlist/${DEEZER_ID}`,
		`https://www.deezer.com/en/playlist/${DEEZER_ID}?utm_source=share#top`,
		`deezer.com/us/playlist/${DEEZER_ID}`,
	])("reads %p", (input) => {
		expect(parsePlaylistLink(input, "deezer")).toEqual({
			source: "deezer",
			id: DEEZER_ID,
		});
	});

	test("recognizes the links made by the share button", () => {
		expect(isDeezerShareLink("https://link.deezer.com/s/30abcDEF")).toBe(true);
		expect(isDeezerShareLink("link.deezer.com/s/30abcDEF")).toBe(true);
		expect(isDeezerShareLink("https://link.deezer.com.evil.com/s/x")).toBe(
			false,
		);
		expect(isDeezerShareLink(DEEZER_ID)).toBe(false);
	});
});

test("a full link wins over the selected source", () => {
	expect(
		parsePlaylistLink(`https://www.deezer.com/playlist/${DEEZER_ID}`, "youtube")
			?.source,
	).toBe("deezer");
	expect(
		parsePlaylistLink(
			`https://www.youtube.com/playlist?list=${YOUTUBE_ID}`,
			"deezer",
		)?.source,
	).toBe("youtube");
});

test.each([
	"",
	"   ",
	"my list",
	"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
	"https://www.deezer.com/fr/album/302127",
	`https://example.com/playlist/${DEEZER_ID}`,
	`https://example.com/?list=${YOUTUBE_ID}`,
])("rejects %p", (input) => {
	expect(parsePlaylistLink(input, "youtube")).toBeNull();
	expect(parsePlaylistLink(input, "deezer")).toBeNull();
});
