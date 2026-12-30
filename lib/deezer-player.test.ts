import { afterEach, beforeEach, expect, setSystemTime, test } from "bun:test";
import { createDeezerPlayer } from "./deezer-player";

const realFetch = globalThis.fetch;
const realAudio = globalThis.Audio;

/** An audio element that plays anything at once. */
class SilentAudio {
	src = "";
	play = async () => {};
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
	expect(urls).toHaveLength(2);
});
