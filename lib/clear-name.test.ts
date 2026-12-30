import { afterEach, expect, spyOn, test } from "bun:test";
import { clearName } from "./clear-name";
import { nameFrom } from "./song-title";

const fetchSpy = spyOn(globalThis, "fetch");
afterEach(() => fetchSpy.mockReset());

const replyWith = (...lists: object[][]) => {
	for (const results of lists) {
		fetchSpy.mockResolvedValueOnce(Response.json({ results }));
	}
};

test("does not ask Apple when the name is already clear", async () => {
	const name = nameFrom("Sigur Rós", "Hoppípolla (Live)");
	expect(await clearName(name)).toEqual(name);
	expect(fetchSpy).not.toHaveBeenCalled();
});

test("fills in the artist without inventing an original name", async () => {
	replyWith([{ artistName: "Umberto Tozzi", trackName: "Gloria", trackId: 1 }]);
	const title = "Umberto Tozzi-Gloria";
	expect(await clearName(nameFrom("", title), title)).toMatchObject({
		artist: "Umberto Tozzi",
		song: "Gloria",
		original: "",
	});
});

test("does not lose the show an opening comes from", async () => {
	replyWith([{ artistName: "LiSA", trackName: "Gurenge", trackId: 1 }]);
	expect(
		await clearName(
			nameFrom("", "Demon Slayer"),
			"Demon Slayer | OP | Gurenge LiSA",
		),
	).toMatchObject({ artist: "LiSA", song: "Gurenge", note: "(Demon Slayer)" });
});

test("does not write a Japanese title twice", async () => {
	const title = "ビビデバ / 星街すいせい";
	const jp = { artistName: "星街すいせい", trackName: "ビビデバ", trackId: 1 };
	replyWith([jp], [{ ...jp, trackName: "BIBBIDIBA" }]);
	expect(await clearName(nameFrom("", title), title)).toMatchObject({
		song: "BIBBIDIBA",
		note: "",
		original: title,
	});
});

test("keeps the original next to the Latin name", async () => {
	const jp = { artistName: "YOASOBI", trackName: "アイドル", trackId: 1 };
	replyWith([jp], [{ ...jp, trackName: "Idol" }]);
	expect(await clearName(nameFrom("YOASOBI", "アイドル (Live)"))).toEqual({
		artist: "YOASOBI",
		song: "Idol",
		note: "(Live)",
		noise: "",
		original: "アイドル",
	});
});

test("converts what Apple does not know", async () => {
	replyWith([]);
	expect(
		await clearName(nameFrom("Би-2", "Полковнику никто не пишет")),
	).toMatchObject({
		artist: "Bi-2",
		song: "Polkovniku nikto ne pishet",
		original: "Би-2 – Полковнику никто не пишет",
	});
});

test("keeps a Japanese name that has no Latin version", async () => {
	replyWith([]);
	const name = nameFrom("CUTIE STREET", "キュートなキューたい");
	expect(await clearName(name)).toEqual(name);
});
