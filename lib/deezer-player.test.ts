import { afterEach, beforeEach, expect, setSystemTime, test } from "bun:test";
import { createDeezerPlayer } from "./deezer-player";

const realFetch = globalThis.fetch;
const realAudio = globalThis.Audio;

/** Links that were played, in order. */
let played: string[];

/** Times the audio element was loaded with nothing to play. */
let nbLoads: number;
let nbPauses: number;

/** An audio element that plays anything at once. */
class SilentAudio {
	src = "";
	play = async () => {
		played.push(this.src);
	};
	load = () => {
		nbLoads++;
	};
	pause = () => {
		nbPauses++;
	};
	removeAttribute = () => {
		this.src = "";
	};
}

const songOf = (id: string, preview: string) => ({
	id,
	artist: "Queen",
	title: `Song ${id}`,
	preview,
});

let urls: string[];
let answers: Response[];

beforeEach(() => {
	urls = [];
	answers = [];
	played = [];
	nbLoads = 0;
	nbPauses = 0;
	globalThis.Audio = SilentAudio as unknown as typeof Audio;
	globalThis.fetch = (async (url: string) => {
		urls.push(url);
		return answers.shift() ?? new Response(null, { status: 502 });
	}) as typeof fetch;
});
afterEach(() => {
	globalThis.fetch = realFetch;
	globalThis.Audio = realAudio;
	setSystemTime();
});

test("asks for as many hits as the game wants", async () => {
	answers = [Response.json([songOf("1", "old")])];
	const player = await createDeezerPlayer();
	expect(await player.loadPlaylist("42", 25)).toEqual(["1"]);
	expect(urls).toEqual(["/api/deezer/playlists/42?hits=25"]);
});

test("lets a click reach the audio element before any song is asked", async () => {
	const player = await createDeezerPlayer();
	player.unlock();
	expect(nbLoads).toBe(1);
	expect(played).toEqual([]);
});

test("still knows the songs of the game when the list changes on the way", async () => {
	setSystemTime(new Date("2026-12-30T10:00:00Z"));
	answers = [
		Response.json([songOf("1", "old"), songOf("2", "old")]),
		Response.json([songOf("2", "new"), songOf("3", "new")]),
	];
	const player = await createDeezerPlayer();
	await player.loadPlaylist("42", 25);

	setSystemTime(new Date("2026-12-30T10:11:00Z"));
	await player.play("1");
	await player.play("2");
	expect(await player.readName("1")).toMatchObject({ song: "Song 1" });
	// The hits, then the playlist: song 1 is in neither
	expect(urls).toHaveLength(3);
	expect(played).toEqual(["old", "new"]);
});

test("asks again for a song whose link was not renewed with the others", async () => {
	setSystemTime(new Date("2026-12-30T10:00:00Z"));
	answers = [
		Response.json([songOf("1", "old 1"), songOf("2", "old 2")]),
		// Deezer had no hits to give, this is the playlist
		Response.json([songOf("2", "new 2")]),
		Response.json([songOf("1", "new 1"), songOf("2", "newer 2")]),
	];
	const player = await createDeezerPlayer();
	await player.loadPlaylist("42", 25);

	setSystemTime(new Date("2026-12-30T10:11:00Z"));
	await player.play("2");
	await player.play("1");
	await player.play("2");
	expect(played).toEqual(["new 2", "new 1", "newer 2"]);
	expect(urls).toHaveLength(3);
});

test("renews a song of the playlist when the server only gives hits", async () => {
	setSystemTime(new Date("2026-12-30T10:00:00Z"));
	answers = [
		// Deezer had no hits to give when the game started
		Response.json([songOf("1", "old 1")]),
		Response.json([songOf("2", "new 2")]),
		Response.json([songOf("1", "new 1")]),
	];
	const player = await createDeezerPlayer();
	await player.loadPlaylist("42", 25);

	setSystemTime(new Date("2026-12-30T10:11:00Z"));
	await player.play("1");
	expect(played).toEqual(["new 1"]);
	expect(urls.at(-1)).toBe("/api/deezer/playlists/42?hits=0");
});

test("says where the song starts: previews have no choice", async () => {
	answers = [Response.json([songOf("1", "link")])];
	const player = await createDeezerPlayer();
	await player.loadPlaylist("42", 25);
	expect(await player.play("1", 60)).toBe(0);
});

test("stops, even a song that was about to play", async () => {
	setSystemTime(new Date("2026-12-30T10:00:00Z"));
	answers = [Response.json([songOf("1", "old")])];
	const player = await createDeezerPlayer();
	await player.loadPlaylist("42", 25);

	// Its link has to be renewed first
	setSystemTime(new Date("2026-12-30T10:11:00Z"));
	answers = [Response.json([songOf("1", "new")])];
	const playing = player.play("1");
	player.stop();
	expect(nbPauses).toBe(1);
	expect(playing).rejects.toMatchObject({ reason: "refused" });
	await playing.catch(() => {});
	expect(played).toEqual([]);
});

test("does not start a song once the game is left", async () => {
	setSystemTime(new Date("2026-12-30T10:00:00Z"));
	answers = [Response.json([songOf("1", "old")])];
	const player = await createDeezerPlayer();
	await player.loadPlaylist("42", 25);

	setSystemTime(new Date("2026-12-30T10:11:00Z"));
	answers = [Response.json([songOf("1", "new")])];
	const playing = player.play("1");
	player.destroy();
	await playing.catch(() => {});
	expect(played).toEqual([]);
});
