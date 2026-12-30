import { describe, expect, test } from "bun:test";
import {
	isDeezerShareLink,
	parsePlaylistLink,
	readTyped,
} from "./playlist-link";
import { PLAYLIST_PRESETS } from "./playlist-presets";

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

describe("readTyped", () => {
	test.each([
		"",
		"  ",
		"rock",
		"greatest hits",
		"2000",
		"80s",
		"deezer",
		"youtube",
		"AC/DC",
		"will.i.am",
		"metallica-greatest-hits",
		"Supercalifragilisticexpialidocious",
	])("takes %p for a search", (text) => {
		expect(readTyped(text)).toEqual({ is: "search" });
	});

	test("recognizes the source of an id alone", () => {
		for (const source of ["youtube", "deezer"] as const)
			for (const { id } of PLAYLIST_PRESETS[source])
				expect(readTyped(` ${id} `)).toEqual({
					is: "playlist",
					playlist: { source, id },
				});
	});

	test.each([
		[
			`https://music.youtube.com/playlist?list=${YOUTUBE_ID}`,
			{ source: "youtube", id: YOUTUBE_ID },
		],
		[
			`deezer.com/fr/playlist/${DEEZER_ID}`,
			{ source: "deezer", id: DEEZER_ID },
		],
	] as const)("opens %p", (text, playlist) => {
		expect(readTyped(text)).toEqual({ is: "playlist", playlist });
	});

	test("keeps the links only the server can read", () => {
		const link = "https://link.deezer.com/s/30abcDEF";
		expect(readTyped(` ${link} `)).toEqual({ is: "share link", link });
	});

	test.each([
		"https://www.deezer.com/fr/album/302127",
		"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
		"youtu.be/dQw4w9WgXcQ",
		"https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
	])("says that %p is not a playlist", (text) => {
		expect(readTyped(text)).toEqual({ is: "other link" });
	});
});
