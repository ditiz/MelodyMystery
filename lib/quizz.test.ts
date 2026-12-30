import { describe, expect, test } from "bun:test";
import {
	buildChoices,
	createSongQueue,
	hasEnoughLeft,
	pickStart,
	scoreFor,
	shuffle,
	stepRounds,
} from "./quizz";
import { nameFrom, type SongName } from "./song-title";

const ids = ["a", "b", "c", "d", "e", "f"];
const nameOf = async (id: string) => nameFrom(`Artist ${id}`, `Song ${id}`);
/** A source whose names need nothing from Apple. */
const reading = (getName: (id: string) => Promise<SongName | null>) => ({
	readName: getName,
	getName,
});
const repeat = (fn: () => void) => {
	for (let i = 0; i < 300; i++) fn();
};

test("shuffle keeps every item and leaves the input alone", () => {
	const input = [...ids];
	expect(shuffle(input).toSorted()).toEqual(ids);
	expect(input).toEqual(ids);
});

describe("createSongQueue", () => {
	/** Looks for a song like the game does, and says what was tried. */
	const search = (
		queue: ReturnType<typeof createSongQueue>,
		plays: (id: string) => boolean,
	) => {
		const tried: string[] = [];
		for (const id of queue.search()) {
			tried.push(id);
			if (plays(id)) {
				queue.done(id);
				return { found: id, tried };
			}
		}
		return { found: null, tried };
	};

	test("asks every song before one comes back", () => {
		const queue = createSongQueue(ids);
		const found = ids.map(() => search(queue, () => true).found);
		expect(found.toSorted()).toEqual(ids);
	});

	test("goes around again when the songs left refuse to play", () => {
		repeat(() => {
			const queue = createSongQueue(ids);
			const onlyA = (id: string) => id === "a";
			expect(search(queue, onlyA).found).toBe("a");
			expect(search(queue, onlyA).found).toBe("a");
		});
	});

	test("tries each song once, then gives up", () => {
		const queue = createSongQueue(ids);
		search(queue, () => true);
		search(queue, () => true);

		const { found, tried } = search(queue, () => false);
		expect(found).toBeNull();
		expect(tried.toSorted()).toEqual(ids);
	});

	test("does not ask the same song twice in a row", () => {
		repeat(() => {
			const queue = createSongQueue(["a", "b", "c"]);
			const found = Array.from({ length: 9 }, () => search(queue, () => true));
			for (let i = 1; i < found.length; i++)
				expect(found[i].found).not.toBe(found[i - 1].found);
		});
	});

	test("keeps the song that waits for a click", () => {
		const queue = createSongQueue(ids);
		const [blocked] = queue.search();
		expect(search(queue, () => true).found).toBe(blocked);
	});

	test("has nothing to ask from an empty playlist", () => {
		expect(search(createSongQueue([]), () => true).found).toBeNull();
	});
});

describe("pickStart", () => {
	test("skips the intro of a normal song", () => {
		repeat(() => {
			const start = pickStart(240);
			expect(start).toBeGreaterThanOrEqual(45);
			expect(start).toBeLessThanOrEqual(90);
		});
	});

	test("always leaves 30s of a 90s anime opening", () => {
		repeat(() => expect(hasEnoughLeft(pickStart(90), 90)).toBe(true));
	});

	test("starts at zero when the video is shorter than a clip", () => {
		expect(pickStart(20)).toBe(0);
	});
});

test("scoreFor loses one point per second and never goes negative", () => {
	expect(scoreFor(0)).toBe(100);
	expect(scoreFor(12_000)).toBe(88);
	expect(scoreFor(500_000)).toBe(0);
});

test("stepRounds goes from one multiple of 5 to the next", () => {
	expect(stepRounds(10, 1)).toBe(15);
	expect(stepRounds(10, -1)).toBe(5);
	expect(stepRounds(12, 1)).toBe(15);
	expect(stepRounds(12, -1)).toBe(10);
	expect(stepRounds(5, -1)).toBe(1);
	expect(stepRounds(1, -1)).toBe(1);
	expect(stepRounds(1, 1)).toBe(5);
});

describe("buildChoices", () => {
	test("returns four different songs including the answer", async () => {
		const choices = await buildChoices("a", ids, reading(nameOf));
		expect(choices).toHaveLength(4);
		expect(new Set(choices?.map((c) => c.id)).size).toBe(4);
		expect(choices).toContainEqual({ id: "a", name: await nameOf("a") });
	});

	test("passes over songs without a name", async () => {
		const choices = await buildChoices(
			"a",
			ids,
			reading(async (id) => (id === "b" || id === "c" ? null : nameOf(id))),
		);
		expect(choices?.map((c) => c.id).toSorted()).toEqual(["a", "d", "e", "f"]);
	});

	test("never shows the same name twice", async () => {
		const choices = await buildChoices(
			"a",
			ids,
			reading(async (id) =>
				id === "b" ? nameFrom("ARTIST A", "Song A") : nameOf(id),
			),
		);
		expect(new Set(choices?.map((c) => c.name.song)).size).toBe(4);
		expect(choices?.some((c) => c.id === "b")).toBe(false);
	});

	test("shows what YouTube adds only to tell two songs apart", async () => {
		const names: Record<string, string> = {
			a: "Numb (Official Video)",
			b: "Numb (Lyrics)",
			c: "Faint (Official Video)",
			d: "Papercut (Live) [HD]",
		};
		const choices = await buildChoices(
			"a",
			Object.keys(names),
			reading(async (id) => nameFrom("Linkin Park", names[id])),
		);
		const notes = choices?.map((c) => [c.id, c.name.note]) ?? [];
		expect(Object.fromEntries(notes)).toEqual({
			a: "(Official Video)",
			b: "(Lyrics)",
			c: "",
			d: "(Live)",
		});
	});

	test("gives up when the playlist is too small or the answer has no name", async () => {
		const small = ["a", "b", "c"];
		expect(await buildChoices("a", small, reading(nameOf))).toBeNull();
		expect(
			await buildChoices(
				"a",
				ids,
				reading(async () => null),
			),
		).toBeNull();
	});

	/** Song 0 is by the first artist of the list, song 1 by the second... */
	const playlistOf = (artists: string[]) => ({
		songIds: artists.map((_, i) => `${i}`),
		getName: async (id: string) => nameFrom(artists[+id], `Song ${id}`),
	});
	const artistsOf = (choices: Awaited<ReturnType<typeof buildChoices>>) =>
		choices?.map((c) => c.name.artist).toSorted();

	test("shows four different artists", async () => {
		const { songIds, getName } = playlistOf([
			...["Queen", "Queen", "QUEEN", "Queen feat. David Bowie"],
			...["Beyoncé", "Beyonce", "Muse", "Muse", "ABBA"],
		]);
		for (let i = 0; i < 100; i++) {
			const choices = await buildChoices("0", songIds, reading(getName));
			const [abba, beyonce, ...others] = artistsOf(choices) ?? [];
			expect(abba).toBe("ABBA");
			expect(beyonce).toStartWith("Beyonc");
			expect(others).toEqual(["Muse", "Queen"]);
		}
	});

	test("repeats an artist only when there are not enough of them", async () => {
		const { songIds, getName } = playlistOf([
			...["Queen", "Queen", "Queen", "Queen", "Muse", "ABBA"],
		]);
		for (let i = 0; i < 100; i++) {
			const choices = await buildChoices("0", songIds, reading(getName));
			expect(artistsOf(choices)).toEqual(["ABBA", "Muse", "Queen", "Queen"]);
		}
	});

	test("does not take unknown artists for the same one", async () => {
		const { songIds, getName } = playlistOf([
			...["", "", "Various Artists", "Various Artists", "Queen", "Queen"],
		]);
		const seen = new Set<string>();
		for (let i = 0; i < 100; i++) {
			const choices = await buildChoices("0", songIds, reading(getName));
			const artists = artistsOf(choices) ?? [];
			expect(artists.filter((a) => a === "Queen").length).toBeLessThan(2);
			seen.add(artists.join());
		}
		expect(seen).toContain(",,Various Artists,Various Artists");
	});

	test("reads few names of a one-artist playlist, and completes only four", async () => {
		const { songIds, getName } = playlistOf(Array(200).fill("방탄소년단"));
		const read = new Set<string>();
		const completed = new Set<string>();

		const choices = await buildChoices("0", songIds, {
			readName: async (id) => {
				read.add(id);
				return getName(id);
			},
			getName: async (id) => {
				completed.add(id);
				return { ...(await getName(id)), artist: "BTS" };
			},
		});
		expect(artistsOf(choices)).toEqual(["BTS", "BTS", "BTS", "BTS"]);
		expect(read.size).toBeLessThanOrEqual(13);
		expect(completed.size).toBe(4);
	});

	test("sees that an artist is the same once its name is completed", async () => {
		const { songIds, getName } = playlistOf([
			...["BTS", "방탄소년단", "", "IU", "IVE", "ILLIT"],
		]);
		for (let i = 0; i < 100; i++) {
			const choices = await buildChoices("0", songIds, {
				readName: getName,
				getName: async (id) => {
					const name = await getName(id);
					return id === "1" || id === "2" ? { ...name, artist: "BTS" } : name;
				},
			});
			expect(artistsOf(choices)).toEqual(["BTS", "ILLIT", "IU", "IVE"]);
		}
	});

	test("goes through the whole playlist when most names are unknown", async () => {
		const songIds = Array.from({ length: 60 }, (_, i) => `${i}`);
		const choices = await buildChoices(
			"0",
			songIds,
			reading(async (id) => (+id < 4 ? nameOf(id) : null)),
		);
		expect(choices?.map((c) => c.id).toSorted()).toEqual(["0", "1", "2", "3"]);
	});
});

test("the guests of a one-artist playlist do not fill every wrong answer", async () => {
	const own = ["answer", ...Array.from({ length: 8 }, (_, i) => `own ${i}`)];
	const guests = ["guest 1", "guest 2", "guest 3"];
	const player = reading(async (id) =>
		nameFrom(id.startsWith("guest") ? `Artist ${id}` : "Ed Sheeran", id),
	);

	// The only answer named after the artist would be the right one
	const draws = await Promise.all(
		Array.from({ length: 300 }, () =>
			buildChoices("answer", [...own, ...guests], player, true),
		),
	);
	const isAlone = (choices: Awaited<(typeof draws)[number]>) =>
		choices?.filter(({ name }) => name.artist === "Ed Sheeran").length === 1;
	expect(draws.filter(isAlone).length).toBeLessThan(30);
});
