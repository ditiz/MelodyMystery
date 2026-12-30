import { expect, test } from "bun:test";
import { splitTitle } from "./song-title";

test("splits the artist from the song", () => {
	expect(splitTitle("Blur - Song 2")).toEqual({
		artist: "Blur",
		song: "Song 2",
		note: "",
	});
	expect(splitTitle("Sigur Rós – Hoppípolla")).toMatchObject({
		artist: "Sigur Rós",
		song: "Hoppípolla",
	});
});

test("keeps dashes that are part of a name", () => {
	expect(splitTitle("Jay-Z - 99 Problems - Live")).toMatchObject({
		artist: "Jay-Z",
		song: "99 Problems - Live",
	});
	expect(splitTitle("Ob-La-Di, Ob-La-Da").artist).toBe("");
});

test("sets aside what YouTube adds at the end", () => {
	expect(splitTitle("Muse - Uprising (Official Video) [HD]")).toEqual({
		artist: "Muse",
		song: "Uprising",
		note: "(Official Video) [HD]",
	});
});

test("never leaves a song without a name", () => {
	expect(splitTitle("(Untitled)")).toMatchObject({ song: "(Untitled)" });
	expect(splitTitle("Sigur Rós - ( )")).toMatchObject({ song: "( )" });
});
