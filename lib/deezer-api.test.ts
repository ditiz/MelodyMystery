import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { fetchPlaylistSongs, resolveShareLink } from "./deezer-api";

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
