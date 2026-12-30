import { describe, expect, test } from "bun:test";
import { nameFrom, readTitle } from "./song-title";

/** "Artist | song | note", which is what the player sees. */
const read = (title: string, channel?: string) => {
	const { artist, song, note } = readTitle(title, channel);
	return [artist, song, note].join(" | ");
};

test("splits the artist from the song", () => {
	expect(read("Blur - Song 2")).toBe("Blur | Song 2 | ");
	expect(read("Sigur Rós – Hoppípolla")).toBe("Sigur Rós | Hoppípolla | ");
	expect(read("Bob Seger- Night Moves")).toBe("Bob Seger | Night Moves | ");
	expect(read("[MV] IU(아이유) _ Palette(팔레트) (Feat. G-DRAGON)")).toBe(
		"IU | Palette | (Feat. G-DRAGON)",
	);
});

test("keeps dashes that are part of a name", () => {
	expect(read("Jay-Z - 99 Problems - Live")).toBe(
		"Jay-Z | 99 Problems - Live | ",
	);
	expect(readTitle("Ob-La-Di, Ob-La-Da").artist).toBe("");
	expect(readTitle("Umberto Tozzi-Gloria").artist).toBe("");
});

describe("channel", () => {
	test("gives the artist of the songs YouTube publishes itself", () => {
		expect(read("Semi-Charmed Life", "Third Eye Blind - Topic")).toBe(
			"Third Eye Blind | Semi-Charmed Life | ",
		);
		// The dash is not a separator there
		expect(read("Hey Jude - Remastered 2015", "The Beatles - Topic")).toBe(
			"The Beatles | Hey Jude | ",
		);
		expect(readTitle("Gloria", "Various Artists - Topic").artist).toBe("");
	});

	test("gives the artist when it is theirs", () => {
		expect(read("Welcome To My Hood (Explicit)", "DJKhaledVEVO")).toBe(
			"DJ Khaled | Welcome To My Hood | ",
		);
		expect(read("Muse Uprising (Official Video)", "Muse")).toBe(
			"Muse | Uprising | ",
		);
		expect(readTitle("Goof troop theme", "urico88").artist).toBe("");
	});

	test("is not the artist when it is a label", () => {
		const title =
			"Abhagi Piya Ki Video Song | Kanika Kapoor | Ahmed Hussain | T-Series";
		expect(read(title, "T-Series")).toBe(" | Abhagi Piya Ki | ");
		expect(readTitle("Let It Go", "DisneyMusicVEVO").artist).toBe("");
		expect(readTitle("Avalon", "CCMusicFactoryVEVO").artist).toBe(
			"CC Music Factory",
		);
	});

	test("tells which part is the artist", () => {
		expect(read("Metallica: One (Official Music Video)", "Metallica")).toBe(
			"Metallica | One | ",
		);
		expect(read("Passenger | Let Her Go (Official Video)", "Passenger")).toBe(
			"Passenger | Let Her Go | ",
		);
		expect(
			read(
				"Valhalla Calling 🔥❄️ | Official Music Video | Ragal Ironbull",
				"Ragal Ironbull",
			),
		).toBe("Ragal Ironbull | Valhalla Calling | ");
		expect(
			read(
				"Numb (Official Music Video) [4K UPGRADE] – Linkin Park",
				"Linkin Park",
			),
		).toBe("Linkin Park | Numb | ");
		expect(readTitle("Rhapsody In Blue: Gershwin", "RoyalDukeJam")).toEqual(
			nameFrom("", "Rhapsody In Blue: Gershwin"),
		);
	});
});

describe("quotes", () => {
	test("hold the song", () => {
		expect(
			read(
				'Sheb Wooley "The Purple People Eater" (Official Video)',
				"All Seasons Music",
			),
		).toBe("Sheb Wooley | The Purple People Eater | ");
		expect(read('Enrico Macias:  "Quand on est Amoureux"')).toBe(
			"Enrico Macias | Quand on est Amoureux | ",
		);
		expect(read("IVE 아이브 'Looks Can Kill' MV", "STARSHIP")).toBe(
			"IVE | Looks Can Kill | ",
		);
		expect(read("YOASOBI「アイドル」 Official Music Video")).toBe(
			"YOASOBI | アイドル | ",
		);
		expect(read("Official髭男dism - Pretender［Official Video］")).toBe(
			"Official髭男dism | Pretender | ",
		);
		expect(read("LiSA 『紅蓮華』 -MUSiC CLiP-")).toBe("LiSA | 紅蓮華 | ");
		expect(read("【MV】CUTIE STREET「キュートなキューたい」")).toBe(
			"CUTIE STREET | キュートなキューたい | ",
		);
	});

	test("do not when they hold a film or a show", () => {
		expect(read('Halle - Part of Your World (From "The Little Mermaid")')).toBe(
			'Halle | Part of Your World | (From "The Little Mermaid")',
		);
		expect(readTitle('Let It Go (From "Frozen" Soundtrack)').artist).toBe("");
		expect(readTitle("TVアニメ「鬼滅の刃」OP").artist).toBe("");
		expect(read('"Freedom" by Anthony Hamilton in "Django Unchained"')).toBe(
			"Anthony Hamilton | Freedom | (Django Unchained)",
		);
	});
});

describe("what YouTube adds", () => {
	test("is set aside", () => {
		expect(readTitle("Muse - Uprising (Official Video) [HD]")).toEqual({
			artist: "Muse",
			song: "Uprising",
			note: "",
			noise: "(Official Video) [HD]",
			original: "",
		});
		expect(read("Dal Av x EVERGLADE - Fading Shadows - Music Video")).toBe(
			"Dal Av x EVERGLADE | Fading Shadows | ",
		);
		expect(read("Megadeth - Peace Sells Music Video FULL!!!")).toBe(
			"Megadeth | Peace Sells | ",
		);
		expect(
			read(
				"DARA - Bangaranga (LIVE) | Bulgaria 🇧🇬 | Grand Final",
				"Eurovision Song Contest",
			),
		).toBe("DARA | Bangaranga | (LIVE)");
		expect(read("Sailor Moon OP 1 ~ Classic - 1080p HD")).toBe(
			" | Sailor Moon OP 1 ~ Classic | ",
		);
	});

	test("is found anywhere after the name", () => {
		expect(
			read("Fetty Wap - Trap Queen (Official Video) Prod. By Tony Fadd"),
		).toBe("Fetty Wap | Trap Queen | ");
		expect(read("Robert Johnson - Me And The Devil Blues With Lyrics")).toBe(
			"Robert Johnson | Me And The Devil Blues | ",
		);
		expect(read("Miss Pooja - Sohnea (Full Song)")).toBe(
			"Miss Pooja | Sohnea | ",
		);
		expect(read("Michel Berger - La groupie (Remasterisé en 2002)")).toBe(
			"Michel Berger | La groupie | ",
		);
	});

	test("is kept when it means something", () => {
		expect(
			read("Lady Gaga - Just Dance (Official Music Video) ft. Colby O'Donis"),
		).toBe("Lady Gaga | Just Dance | ft. Colby O'Donis");
		expect(read("The Weeknd - Starboy ft. Daft Punk (Official Video)")).toBe(
			"The Weeknd | Starboy | ft. Daft Punk",
		);
		expect(
			read("MYTH & ROID - JINGO JUNGLE (Youjo Senki(Tanya) Opening)"),
		).toBe("MYTH & ROID | JINGO JUNGLE | (Youjo Senki(Tanya) Opening)");
		expect(read("Metallica - One (Live) (Official Music Video)")).toBe(
			"Metallica | One | (Live)",
		);
		expect(read("Lauryn Hill - Doo Wop (That Thing) (Official HD Video)")).toBe(
			"Lauryn Hill | Doo Wop | (That Thing)",
		);
	});

	test("never hides the name of a song", () => {
		expect(read("RESCENE (리센느) 'With' Official MV", "RESCENE")).toBe(
			"RESCENE | With | ",
		);
		expect(read("RESCENE (리센느) 'Pretty Girl' Special Video")).toBe(
			"RESCENE | Pretty Girl | ",
		);
		expect(readTitle("(Untitled)").song).toBe("(Untitled)");
		expect(readTitle("Sigur Rós - ( )").song).toBe("( )");
		expect(read("India.Arie - Video")).toBe("India.Arie | Video | ");
		expect(read("Lana Del Rey - Video Games")).toBe(
			"Lana Del Rey | Video Games | ",
		);
		expect(read("The Buggles - Video Killed The Radio Star")).toBe(
			"The Buggles | Video Killed The Radio Star | ",
		);
	});
});

describe("names given in two alphabets", () => {
	test("keeps the Latin one and remembers the original", () => {
		expect(
			readTitle("BTS (방탄소년단) '봄날 (Spring Day)' Official MV"),
		).toMatchObject({ artist: "BTS", song: "Spring Day", original: "봄날" });
		expect(
			readTitle(
				"ILLIT (아일릿) '체포하겠어 (You’re Under Arrest)’ Official MV",
			),
		).toMatchObject({
			artist: "ILLIT",
			song: "You’re Under Arrest",
			original: "체포하겠어",
		});
		expect(
			readTitle("PSY - GANGNAM STYLE(강남스타일) M/V", "officialpsy"),
		).toMatchObject({
			artist: "PSY",
			song: "GANGNAM STYLE",
			note: "",
			original: "강남스타일",
		});
	});

	test("keeps brackets that are part of an artist", () => {
		expect(nameFrom("F(x)", "Electric Shock").artist).toBe("F(x)");
		expect(read("f(x) - Electric Shock (Official Video)")).toBe(
			"f(x) | Electric Shock | ",
		);
		expect(readTitle("아이유(IU) - Lilac").artist).toBe("IU");
	});

	test("finds them inside quotes", () => {
		expect(readTitle("JISOO - ‘꽃(FLOWER)’ M/V", "BLACKPINK")).toMatchObject({
			artist: "JISOO",
			song: "FLOWER",
			original: "꽃",
		});
	});

	test("reads a title that says everything twice", () => {
		expect(
			readTitle(
				"米津玄師 - さよーならまたいつか！ Kenshi Yonezu - Sayonara, Mata Itsuka !",
				"Kenshi Yonezu  米津玄師",
			),
		).toMatchObject({
			artist: "Kenshi Yonezu",
			song: "Sayonara, Mata Itsuka !",
			original: "さよーならまたいつか!",
		});
		expect(
			readTitle(
				"アイナ・ジ・エンド / 革命道中 - On The Way [Official Music Video]（TVアニメ『ダンダダン』オープニングテーマ）",
				"アイナ・ジ・エンド Official",
			),
		).toMatchObject({
			artist: "アイナ・ジ・エンド",
			song: "On The Way",
			original: "革命道中",
		});
	});

	test("does not take a version for a name", () => {
		expect(read("YOASOBI - アイドル (Live)")).toBe(
			"YOASOBI | アイドル | (Live)",
		);
	});
});

test("finds the artist in Japanese brackets", () => {
	expect(read("【Ado】うっせぇわ", "Ado")).toBe("Ado | うっせぇわ | ");
	expect(read("【imase】NIGHT DANCER（MV）", "imase")).toBe(
		"imase | NIGHT DANCER | ",
	);
});

test("keeps the name of the show for an opening", () => {
	expect(read("Overlord Opening | Clattanoia by OxT")).toBe(
		"OxT | Clattanoia | (Overlord Opening)",
	);
	expect(read('Demon Slayer | OP | "Gurenge" by LiSA HD')).toBe(
		"LiSA | Gurenge | (Demon Slayer)",
	);
	expect(read('Hunter X Hunter Opening 1 "Departure!" by Masatoshi Ono')).toBe(
		"Masatoshi Ono | Departure! | (Hunter X Hunter Opening 1)",
	);
	expect(read("Stand by Me")).toBe(" | Stand by Me | ");
	expect(read("Ben E. King - Stand by Me | Live")).toBe(
		"Ben E. King | Stand by Me | ",
	);
	expect(read("OP 1 | Toradora! [1080p]")).toBe(" | Toradora! | ");
	expect(read("Guilty Crown - 【Official OP】 - Extreme HD")).toBe(
		"Guilty Crown | Extreme | ",
	);
});

test("finds the artist on either side of a slash", () => {
	const channel = "サカナクション sakanaction";
	const expected = { artist: "サカナクション", song: "怪獣" };
	expect(
		readTitle("サカナクション / 怪獣　-Music Video-", channel),
	).toMatchObject(expected);
	expect(readTitle("怪獣 / サカナクション", channel)).toMatchObject(expected);
});
