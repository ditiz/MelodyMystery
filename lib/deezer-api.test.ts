import { afterEach, describe, expect, spyOn, test } from "bun:test";
import {
	fetchArtistHits,
	fetchPlaylistSongs,
	fetchSongs,
	resolveShareLink,
} from "./deezer-api";

const fetchSpy = spyOn(globalThis, "fetch");
afterEach(() => fetchSpy.mockReset());

const replyWith = (...responses: Response[]) => {
	for (const response of responses) fetchSpy.mockResolvedValueOnce(response);
};
const redirectTo = (location: string) =>
	new Response(null, { status: 302, headers: { location } });

describe("fetchPlaylistSongs", () => {
	test("keeps the tracks that have a preview", async () => {
		const artist = { name: "Queen" };
		replyWith(
			Response.json({
				data: [
					{ id: 1, title_short: "Bohemian Rhapsody", preview: "u1", artist },
					{ id: 2, title_short: "No preview here", preview: "", artist },
				],
			}),
		);
		expect(await fetchPlaylistSongs("42")).toEqual([
			{ id: "1", artist: "Queen", title: "Bohemian Rhapsody", preview: "u1" },
		]);
	});

	test("returns null for an unknown playlist, which Deezer answers with a 200", async () => {
		replyWith(Response.json({ error: { code: 800, message: "no data" } }));
		expect(await fetchPlaylistSongs("42")).toBeNull();
	});

	test("does not mistake a quota error for a missing playlist", async () => {
		replyWith(Response.json({ error: { code: 4, message: "Quota" } }));
		await expect(fetchPlaylistSongs("42")).rejects.toThrow("Quota");
	});
});

const tracksOf = (...titles: string[]) =>
	Response.json({
		data: titles.map((title, i) => ({
			id: i + 1,
			title_short: title,
			preview: title === "Muted" ? "" : `u${i + 1}`,
			artist: { name: "Queen" },
		})),
	});
const songs = (nb: number) => Array.from({ length: nb }, (_, i) => `Hit ${i}`);
const titles = (found: { title: string }[] | null) =>
	found?.map(({ title }) => title);

describe("fetchArtistHits", () => {
	const hitsAmong = async (nbHits: number, ...names: string[]) => {
		replyWith(tracksOf(...names));
		return titles(await fetchArtistHits(412, nbHits));
	};

	test("asks for the top songs of the artist", async () => {
		replyWith(tracksOf("Radio Ga Ga"));
		expect(await fetchArtistHits(412, 25)).toEqual([
			{ id: "1", artist: "Queen", title: "Radio Ga Ga", preview: "u1" },
		]);
		expect(fetchSpy.mock.lastCall?.[0]).toBe(
			"https://api.deezer.com/artist/412/top?limit=100",
		);
	});

	test("keeps the most popular first, and no more than asked", async () => {
		expect(await hitsAmong(2, "One", "Two", "Three")).toEqual(["One", "Two"]);
	});

	test("does not count a song without a preview", async () => {
		expect(await hitsAmong(2, "Muted", "Two", "Three")).toEqual([
			"Two",
			"Three",
		]);
	});

	test("keeps one version of each song", async () => {
		expect(await hitsAmong(25, "Halo", "Halo (Live)", "HALO")).toEqual([
			"Halo",
		]);
	});

	test("counts the parts of a song as one", async () => {
		expect(
			await hitsAmong(
				25,
				"Another Brick in the Wall, Pt. 2",
				"Another Brick in the Wall, Pt. 1",
				"Tum Kya Mile",
				"Tum Kya Mile, Pt. 1",
				"Party",
			),
		).toEqual(["Another Brick in the Wall, Pt. 2", "Tum Kya Mile", "Party"]);
	});

	test("leaves out a medley of songs that are there", async () => {
		expect(
			await hitsAmong(
				25,
				"One More Time / Aerodynamic",
				"One More Time",
				'"Heroes" / "Helden"',
				'"Heroes"',
				"Drowned World / Substitute for Love",
			),
		).toEqual([
			"One More Time",
			'"Heroes"',
			"Drowned World / Substitute for Love",
		]);
	});

	test("leaves Christmas out, but not Santa Rosa", async () => {
		expect(
			await hitsAmong(
				25,
				"Thank God It's Christmas",
				"Happy Xmas (War Is Over)",
				"Mon plus beau Noël",
				"Santa Claus Is Coming To Town",
				"Peace On Earth / Little Drummer Boy",
				"Santa Baby",
				"O Holy Night",
				"Feliz Navidad",
				"Jingle Bell Rock",
				"Santa Rosa",
			),
		).toEqual(["Santa Rosa"]);
	});
});

describe("fetchSongs", () => {
	const QUEEN = "4696861764";

	test("gives the hits of an artist preset", async () => {
		replyWith(tracksOf(...songs(30)));
		expect(await fetchSongs(QUEEN, 25)).toHaveLength(25);
		expect(fetchSpy).toHaveBeenCalledTimes(1);
	});

	test("gives the playlist when there are too few hits", async () => {
		replyWith(tracksOf(...songs(9)), tracksOf("From the playlist"));
		expect(titles(await fetchSongs(QUEEN, 25))).toEqual(["From the playlist"]);
	});

	test("gives the playlist when Deezer has no hits to give", async () => {
		const log = spyOn(console, "error").mockImplementation(() => {});
		replyWith(
			new Response(null, { status: 500 }),
			tracksOf("From the playlist"),
		);
		expect(titles(await fetchSongs(QUEEN, 25))).toEqual(["From the playlist"]);
		expect(log).toHaveBeenCalledTimes(1);
		log.mockRestore();
	});

	test("gives the playlist of an artist preset when no hits are asked", async () => {
		replyWith(tracksOf(...songs(60)));
		expect(await fetchSongs(QUEEN, 0)).toHaveLength(60);
		expect(fetchSpy.mock.lastCall?.[0]).toContain(`/playlist/${QUEEN}/`);
	});

	test("does not touch the other playlists", async () => {
		replyWith(tracksOf(...songs(60)));
		expect(await fetchSongs("42", 25)).toHaveLength(60);
		expect(fetchSpy.mock.lastCall?.[0]).toContain("/playlist/42/");
	});
});

describe("resolveShareLink", () => {
	const link = "https://link.deezer.com/s/abc";

	test("follows redirects up to the playlist", async () => {
		replyWith(
			redirectTo("https://www.deezer.com/share?x=1"),
			redirectTo("https://www.deezer.com/fr/playlist/123?utm_source=x"),
		);
		expect(await resolveShareLink(link)).toBe("123");
	});

	test("never leaves deezer.com", async () => {
		replyWith(redirectTo("https://evil.example/playlist/123"));
		expect(await resolveShareLink(link)).toBeNull();
		expect(fetchSpy).toHaveBeenCalledTimes(1);

		fetchSpy.mockClear();
		expect(await resolveShareLink("http://169.254.169.254/s/x")).toBeNull();
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	test("gives up on a link to something else", async () => {
		replyWith(
			redirectTo("https://www.deezer.com/fr/album/1"),
			new Response("page"),
		);
		expect(await resolveShareLink(link)).toBeNull();
	});
});
