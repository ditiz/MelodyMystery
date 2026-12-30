import { describe, expect, test } from "bun:test";
import artists from "@/data/playlist-artists.json";
import youtubeHits from "@/data/youtube-hits.json";
import { BATTLE_HITS, MIN_HITS } from "./hits";
import { splitName } from "./lettering";
import { parsePlaylistLink } from "./playlist-link";
import {
	isForOneArtist,
	PLAYLIST_PRESETS,
	presetsFor,
} from "./playlist-presets";
import { STYLES } from "./playlist-styles";

describe.each(["youtube", "deezer"] as const)("%s presets", (source) => {
	const presets = PLAYLIST_PRESETS[source];

	test("have an id of their source", () => {
		for (const { id } of presets)
			expect(parsePlaylistLink(id, source)).toEqual({ source, id });
	});

	test("are all different", () => {
		const count = (key: "id" | "name") =>
			new Set(presets.map((preset) => preset[key])).size;
		expect(count("id")).toBe(presets.length);
		expect(count("name")).toBe(presets.length);
	});

	test("have styles to filter by", () => {
		for (const { styles } of presets) {
			expect(styles.length).toBeGreaterThan(0);
			for (const style of styles) expect(STYLES).toHaveProperty(style);
		}
		const used = new Set(presets.flatMap(({ styles }) => styles));
		expect(used.size).toBe(Object.keys(STYLES).length);
	});

	// When this fails: python3 scripts/playlist-artists.py
	test("have their artists written down for the search", () => {
		for (const { id } of presets) expect(artists).toHaveProperty(id);
	});

	// Covers drop what they cannot draw and cut long lines
	test("have a name that fits on a cover", () => {
		for (const { name } of presets)
			expect(splitName(name).join("")).toBe(
				name.toUpperCase().replaceAll(" ", ""),
			);
	});

	test("are all there, except one-artist ones in an artist battle", () => {
		expect(presetsFor(source)).toEqual(presets);
		expect(presetsFor(source, "songs")).toEqual(presets);

		const left = presetsFor(source, "artists");
		const hidden = presets.filter((preset) => !left.includes(preset));
		expect(hidden.length).toBeGreaterThan(0);
		for (const { styles } of hidden) expect(styles).toContain("artists");
		for (const { styles } of left) expect(styles).not.toContain("artists");
	});
});

test("Deezer artist presets say who the artist is", () => {
	const isForOne = ({ styles }: { styles: string[] }) =>
		styles.includes("artists");
	const artistIds = PLAYLIST_PRESETS.deezer
		.filter(isForOne)
		.map(({ artistId }) => artistId);

	for (const id of artistIds) expect(Number.isInteger(id)).toBe(true);
	expect(new Set(artistIds).size).toBe(artistIds.length);

	const others = PLAYLIST_PRESETS.deezer.filter((preset) => !isForOne(preset));
	for (const preset of others) expect(preset).not.toHaveProperty("artistId");
});

// When this fails: python3 scripts/youtube-hits.py
test("YouTube artist presets have their most viewed videos written down", () => {
	const ids = PLAYLIST_PRESETS.youtube
		.filter(({ styles }) => styles.includes("artists"))
		.map(({ id }) => id);
	expect(Object.keys(youtubeHits).toSorted()).toEqual(ids.toSorted());

	for (const hits of Object.values(youtubeHits)) {
		expect(hits.length).toBeGreaterThanOrEqual(MIN_HITS);
		expect(hits.length).toBeLessThanOrEqual(BATTLE_HITS);
		expect(new Set(hits).size).toBe(hits.length);
	}
});

test("isForOneArtist knows our presets, and nothing else", () => {
	expect(isForOneArtist({ source: "deezer", id: "4696861764" })).toBe(true);
	expect(isForOneArtist({ source: "youtube", id: "4696861764" })).toBe(false);
	expect(isForOneArtist({ source: "deezer", id: "1306931615" })).toBe(false);
	expect(isForOneArtist({ source: "deezer", id: "42" })).toBe(false);
});
