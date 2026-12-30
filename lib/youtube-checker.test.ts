import { describe, expect, test } from "bun:test";
import { createYoutubeChecker } from "./youtube-checker";

const PLAYING = 1;

/** Plays the videos it is given, unless their id says otherwise. */
function createFakePlayer() {
	const log: string[] = [];
	let settle = { onPlaying: (_url: string) => {}, onError: () => {} };

	const open = async (events: typeof settle) => {
		settle = events;
		return {
			mute: () => log.push("mute"),
			stopVideo: () => log.push("stop"),
			destroy: () => log.push("destroy"),
			loadVideoById: (id: string) => {
				log.push(id);
				setTimeout(() => {
					if (id.startsWith("ok")) settle.onPlaying(`https://y.t/?v=${id}`);
					if (id.startsWith("no")) settle.onError();
				}, PLAYING);
			},
		};
	};
	return { log, open, say: (url: string) => settle.onPlaying(url) };
}

describe("canPlay", () => {
	test("tells which videos play, one at a time and without a sound", async () => {
		const { log, open } = createFakePlayer();
		const checker = createYoutubeChecker(open);

		const answers = await Promise.all(
			["ok1", "no1", "ok2"].map(checker.canPlay),
		);
		expect(answers).toEqual([true, false, true]);
		expect(log).toEqual([
			"mute",
			"ok1",
			"stop",
			"mute",
			"no1",
			"stop",
			"mute",
			"ok2",
			"stop",
		]);
	});

	test("gives up on a video that never starts, and goes on", async () => {
		const { open } = createFakePlayer();
		const checker = createYoutubeChecker(open, 20);

		expect(await checker.canPlay("stuck")).toBe(false);
		expect(await checker.canPlay("ok1")).toBe(true);
	});

	test("does not take the end of the last video for the next one", async () => {
		const { open, say } = createFakePlayer();
		const checker = createYoutubeChecker(open, 30);

		const answer = checker.canPlay("stuck");
		await Bun.sleep(5);
		say("https://y.t/?v=ok1");
		expect(await answer).toBe(false);
	});

	test("tries a video only once", async () => {
		const { log, open } = createFakePlayer();
		const checker = createYoutubeChecker(open);

		await checker.canPlay("ok1");
		await checker.canPlay("ok1");
		expect(log.filter((entry) => entry === "ok1")).toHaveLength(1);
	});

	test("stops when the game is left", async () => {
		const { log, open } = createFakePlayer();
		const checker = createYoutubeChecker(open);

		const pending = [checker.canPlay("stuck"), checker.canPlay("ok1")];
		await Bun.sleep(5);
		checker.destroy();
		expect(await Promise.all(pending)).toEqual([false, false]);
		expect(log).not.toContain("ok1");
		expect(log).toContain("destroy");
	});

	test("does not open a player when nothing is asked", () => {
		const { log, open } = createFakePlayer();
		createYoutubeChecker(open).destroy();
		expect(log).toEqual([]);
	});
});
