import { expect, test } from "bun:test";
import { findNextSong } from "./next-song";
import { createSongQueue } from "./quizz";
import { PlaybackError, type PlaybackFailure } from "./song-player";
import { nameFrom } from "./song-title";

const PLAYLIST = ["a", "b", "c", "d", "e", "f"];

/** Starts every song at 60 seconds, unless it has a reason not to. */
function setup(
	failures: Record<string, PlaybackFailure> = {},
	songs = PLAYLIST,
) {
	const asked: string[] = [];
	const readName = async (id: string) => nameFrom(`Artist ${id}`, `Song ${id}`);
	const player = {
		readName,
		getName: readName,
		play: async (id: string) => {
			asked.push(id);
			if (failures[id]) throw new PlaybackError(failures[id]);
			return 60;
		},
	};
	const queue = createSongQueue(songs);
	const find = (isLeft = () => false) =>
		findNextSong(
			{ player, queue, songIds: songs, isForOneArtist: false },
			isLeft,
		);
	return { asked, find };
}
const failAll = (reason: PlaybackFailure) =>
	Object.fromEntries(PLAYLIST.map((id) => [id, reason]));

test("finds a song that plays, and four names to choose from", async () => {
	const { asked, find } = setup();
	const found = await find();
	if (!found || typeof found === "string") throw new Error("Nothing found");
	expect(found.answerId).toBe(asked[0]);
	expect(found.start).toBe(60);
	expect(found.choices).toHaveLength(4);
	expect(found.choices.map(({ id }) => id)).toContain(found.answerId);
});

test("does not play the same song twice before all the others", async () => {
	const { asked, find } = setup();
	for (let i = 0; i < PLAYLIST.length; i++) await find();
	expect(asked.toSorted()).toEqual(PLAYLIST);
});

// Safari only accepts a song asked during the click
test("asks for the first song right away", () => {
	const { asked, find } = setup();
	find();
	expect(asked).toHaveLength(1);
});

test("passes over the songs that are refused", async () => {
	const { a, ...others } = failAll("refused");
	const found = await setup(others).find();
	expect(found).toMatchObject({ answerId: "a" });
});

test("waits for a click when the browser wants one, then plays that song", async () => {
	const failures = failAll("autoplay");
	const { asked, find } = setup(failures);
	expect(await find()).toBe("autoplay");
	const [first] = asked;
	delete failures[first];
	expect(await find()).toMatchObject({ answerId: first });
});

test("gives up after two songs that never start", async () => {
	const { asked, find } = setup(failAll("timeout"));
	expect(await find()).toBe("timeout");
	expect(asked).toHaveLength(2);
});

test("gives up when nothing plays, or when there are not four names", async () => {
	expect(await setup(failAll("refused")).find()).toBe("no-choices");
	expect(await setup({}, ["a", "b", "c"]).find()).toBe("no-choices");
});

test("stops once the game is left", async () => {
	const { asked, find } = setup(failAll("refused"));
	expect(await find(() => true)).toBeNull();
	expect(asked).toHaveLength(1);
});
