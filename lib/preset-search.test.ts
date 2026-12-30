import { describe, expect, test } from "bun:test";
import type { PlaylistPreset } from "@/types/Playlist";
import type { Style } from "./playlist-styles";
import { createPresetSearch } from "./preset-search";

const preset = (
	name: string,
	styles: Style[],
	description = "",
): PlaylistPreset => ({ id: name, name, description, styles });

const PRESETS = [
	preset("90s Rock", ["rock"], "The rock anthems of the 1990s"),
	preset("Rock", ["rock"]),
	preset("Grunge", ["rock"], "Seattle and beyond"),
	preset("Hip-Hop Party", ["rap", "moods"]),
	preset("90s R&B", ["rap"]),
	preset("Bollywood", ["indian"], "The songs of Hindi films"),
	preset("Tamil Hits", ["indian"]),
	preset("AC/DC", ["artists", "rock"], "The best of AC/DC"),
	preset("Guns N' Roses", ["artists", "rock"]),
	preset("Beyoncé", ["artists", "pop"]),
	preset("Metallica", ["artists", "metal"]),
	preset("80s Movies", ["screen"]),
];

const ARTISTS = {
	"90s Rock": ["Oasis", "Pearl Jam", "Nirvana"],
	Grunge: ["Nirvana", "Pearl Jam"],
	Bollywood: ["A.R. Rahman", "Arijit Singh"],
	"80s Movies": ["Kenny Loggins", "Prince", "Kenny Rogers", "Raphael"],
	"90s R&B": ["Nelly", "Seal"],
};

const search = createPresetSearch(PRESETS, ARTISTS);
const namesFor = (query: string) => search(query).map((f) => f.preset.name);

describe("createPresetSearch", () => {
	test("gives everything, in order, when nothing is asked", () => {
		expect(search("")).toEqual(PRESETS.map((preset) => ({ preset })));
		expect(namesFor("  & ")).toHaveLength(PRESETS.length);
	});

	test("puts the closest name first", () => {
		expect(namesFor("rock").slice(0, 2)).toEqual(["Rock", "90s Rock"]);
	});

	test("finds a name while it is being typed", () => {
		expect(namesFor("bol")).toEqual(["Bollywood"]);
		expect(namesFor("90")).toEqual(["90s Rock", "90s R&B"]);
	});

	test("needs every word", () => {
		expect(namesFor("90s rock")).toEqual(["90s Rock"]);
		expect(namesFor("rock 90s")).toEqual(["90s Rock"]);
	});

	test.each([
		["bolywood", "Bollywood"],
		["bollywodo", "Bollywood"],
		["metalica", "Metallica"],
		["gruneg", "Grunge"],
		["beyonse", "Beyoncé"],
	])("forgives typos: %s", (query, name) => {
		expect(namesFor(query)[0]).toBe(name);
	});

	test.each([
		["beyonce", "Beyoncé"],
		["BEYONCÉ", "Beyoncé"],
		["acdc", "AC/DC"],
		["ac dc", "AC/DC"],
		["hip hop", "Hip-Hop Party"],
		["hiphop", "Hip-Hop Party"],
		["guns n roses", "Guns N' Roses"],
		["guns'n'roses", "Guns N' Roses"],
		["r&b", "90s R&B"],
		["rnb", "90s R&B"],
		["r'n'b", "90s R&B"],
		["r and b", "90s R&B"],
		["80's", "80s Movies"],
	])("does not care how it is written: %s", (query, name) => {
		expect(namesFor(query)[0]).toBe(name);
	});

	test("prefers a decade in the name to one in the description", () => {
		const search = createPresetSearch([
			preset("Punk", ["rock"], "The classics of the early 1980s"),
			preset("80s Metal", ["metal"]),
		]);
		expect(search("eighties")[0].preset.name).toBe("80s Metal");
	});

	test("understands other words for a style or a decade", () => {
		expect(namesFor("india")).toEqual(["Bollywood", "Tamil Hits"]);
		expect(namesFor("musique indienne")).toEqual(["Bollywood", "Tamil Hits"]);
		expect(namesFor("cinema")).toEqual(["80s Movies"]);
		expect(namesFor("1980s")).toEqual(["80s Movies"]);
		expect(namesFor("eighties")).toEqual(["80s Movies"]);
	});

	test("finds who plays in a playlist, the most present first", () => {
		expect(search("nirvana")).toEqual([
			{ preset: PRESETS[2], artist: "Nirvana" },
			{ preset: PRESETS[0], artist: "Nirvana" },
		]);
		expect(search("ar rahman")[0].artist).toBe("A.R. Rahman");
		expect(search("nirvanna")[0].artist).toBe("Nirvana");
	});

	test("names the artist with the most words in common", () => {
		expect(search("kenny rogers")[0].artist).toBe("Kenny Rogers");
	});

	test("only names an artist when nothing else explains the result", () => {
		expect(search("bollywood")).toEqual([{ preset: PRESETS[5] }]);
	});

	test("settles for some of the words when no playlist has them all", () => {
		expect(namesFor("bollywood for my wedding")).toEqual(["Bollywood"]);
	});

	test("does not see artists everywhere", () => {
		expect(namesFor("rap")).toEqual(["Hip-Hop Party", "90s R&B"]);
		expect(namesFor("noel")).toEqual([]);
		expect(search("raph")[0].artist).toBe("Raphael");
		expect(search("seal")[0].artist).toBe("Seal");
	});

	test("finds nothing for nonsense", () => {
		expect(namesFor("xqzw")).toEqual([]);
	});
});
