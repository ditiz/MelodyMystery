import {
	afterEach,
	beforeEach,
	expect,
	setSystemTime,
	spyOn,
	test,
} from "bun:test";
import { findStoreName } from "./apple-names";
import { nameFrom } from "./song-title";

const fetchSpy = spyOn(globalThis, "fetch");
let now = Date.parse("2026-01-01");
beforeEach(() => {
	// Past any pause left by the test before
	now += 3_600_000;
	setSystemTime(now);
});
afterEach(() => {
	fetchSpy.mockReset();
	setSystemTime();
});

const replyWith = (
	...lists: [artist: string, song: string, id?: number][][]
) => {
	for (const list of lists) {
		const results = list.map(([artistName, trackName, trackId = 1]) => ({
			artistName,
			trackName,
			trackId,
		}));
		fetchSpy.mockResolvedValueOnce(Response.json({ results }));
	}
};
const urlOf = (call: number) => new URL(String(fetchSpy.mock.calls[call][0]));

test("takes the result that can be read in the title", async () => {
	replyWith([
		["Willie Nelson", "Georgia on My Mind"],
		["Ray Charles", "Georgia On My Mind (Remastered)"],
	]);
	const title = "Georgia On My Mind Ray Charles";
	expect(await findStoreName(nameFrom("", title), title)).toEqual({
		artist: "Ray Charles",
		song: "Georgia On My Mind",
	});
	expect(urlOf(0).searchParams.get("term")).toBe(title);
	expect(urlOf(0).searchParams.get("country")).toBe("US");
});

test("reads the artist in the name of the channel", async () => {
	replyWith([["Ocean Colour Scene", "Travellers Tune"]]);
	expect(
		await findStoreName(
			nameFrom("", "Travellers Tune"),
			"Travellers Tune OceanColourScene",
		),
	).toEqual({ artist: "Ocean Colour Scene", song: "Travellers Tune" });
});

test("prefers the longest song name", async () => {
	replyWith([
		["Muse", "Home"],
		["Muse", "Home Sweet Home"],
	]);
	const title = "Muse Home Sweet Home";
	expect((await findStoreName(nameFrom("", title), title))?.song).toBe(
		"Home Sweet Home",
	);
});

test("does not find short names inside other words", async () => {
	replyWith([["Al", "Hero"]]);
	const title = "Heroes theme salemnia";
	expect(await findStoreName(nameFrom("", title), title)).toBeNull();
});

test("goes through the Japanese store for a Japanese name", async () => {
	replyWith(
		[
			["YOASOBI", "群青", 7],
			["YOASOBI", "アイドル", 8],
			["Karaoke Band", "アイドル", 9],
		],
		[
			["YOASOBI", "Idol", 8],
			["Karaoke Band", "Idol", 9],
		],
	);
	expect(
		await findStoreName(nameFrom("YOASOBI", "アイドル"), "YOASOBI「アイドル」"),
	).toEqual({ artist: "YOASOBI", song: "Idol" });
	expect(urlOf(0).searchParams.get("country")).toBe("JP");
	expect(urlOf(1).pathname).toBe("/lookup");
	expect(urlOf(1).searchParams.get("id")).toBe("8,9");
});

test("accepts an artist who is only readable in one of the stores", async () => {
	replyWith([["米津玄師", "感電", 3]], [["Kenshi Yonezu", "KANDEN", 3]]);
	expect(
		await findStoreName(
			nameFrom("Kenshi Yonezu", "感電"),
			"Kenshi Yonezu - 感電",
		),
	).toEqual({ artist: "Kenshi Yonezu", song: "KANDEN" });

	replyWith([["サカナクション", "怪獣", 4]], [["sakanaction", "Kaiju", 4]]);
	expect(
		await findStoreName(
			nameFrom("サカナクション", "怪獣"),
			"サカナクション / 怪獣",
		),
	).toEqual({ artist: "sakanaction", song: "Kaiju" });
});

test("finds a Japanese artist nobody pointed at", async () => {
	replyWith(
		[["星街すいせい", "ビビデバ", 5]],
		[["Hoshimachi Suisei", "BIBBIDIBA", 5]],
	);
	const title = "ビビデバ / 星街すいせい";
	expect(await findStoreName(nameFrom("", title), title)).toEqual({
		artist: "Hoshimachi Suisei",
		song: "BIBBIDIBA",
	});
});

test("reads the names that give both versions", async () => {
	replyWith([["tuki.", "晩餐歌 - Bansanka", 5]], [["TUKI.", "Bansanka", 5]]);
	expect(
		await findStoreName(nameFrom("tuki.", "晩餐歌"), "tuki.『晩餐歌』"),
	).toEqual({ artist: "TUKI.", song: "Bansanka" });

	replyWith(
		[["アイナ・ジ・エンド", "革命道中 - On The Way", 6]],
		[["AiNA THE END", "On The Way", 6]],
	);
	expect(
		await findStoreName(
			nameFrom("アイナ・ジ・エンド", "On The Way"),
			"アイナ・ジ・エンド / 革命道中 - On The Way",
		),
	).toEqual({ artist: "AiNA THE END", song: "On The Way" });
});

test("refuses another song of the same artist", async () => {
	replyWith([["CUTIE STREET", "CUTIE SPHERE", 5]]);
	const name = nameFrom("CUTIE STREET", "キュートなキューたい");
	expect(
		await findStoreName(name, "CUTIE STREET「キュートなキューたい」"),
	).toBeNull();
	expect(fetchSpy).toHaveBeenCalledTimes(1);
});

test("returns nothing when the song is not sold in the US", async () => {
	replyWith([["CUTIE STREET", "キュートなキューたい", 6]], []);
	const name = nameFrom("CUTIE STREET", "キュートなキューたい");
	expect(
		await findStoreName(name, "CUTIE STREET「キュートなキューたい」"),
	).toBeNull();
});

test("stops asking for a minute once refused", async () => {
	const name = nameFrom("", "Song");
	fetchSpy.mockResolvedValueOnce(new Response(null, { status: 403 }));
	expect(await findStoreName(name, "Song")).toBeNull();
	expect(await findStoreName(name, "Song")).toBeNull();
	expect(fetchSpy).toHaveBeenCalledTimes(1);

	setSystemTime(now + 61_000);
	replyWith([]);
	await findStoreName(name, "Song");
	expect(fetchSpy).toHaveBeenCalledTimes(2);
});

test("a slow answer is not a refusal", async () => {
	const name = nameFrom("", "Song");
	fetchSpy.mockRejectedValueOnce(new DOMException("Too slow", "TimeoutError"));
	expect(await findStoreName(name, "Song")).toBeNull();
	replyWith([]);
	await findStoreName(name, "Song");
	expect(fetchSpy).toHaveBeenCalledTimes(2);
});
