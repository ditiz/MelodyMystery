import { expect, test } from "bun:test";
import { isLatin, toLatin } from "./latin";

test("isLatin accepts accents, digits and symbols", () => {
	expect(isLatin("Céline Dion – Ça ira (99) ♥")).toBe(true);
	expect(isLatin("Би-2")).toBe(false);
	expect(isLatin("Official髭男dism")).toBe(false);
});

test("converts Russian", () => {
	expect(toLatin("Полковнику никто не пишет")).toBe(
		"Polkovniku nikto ne pishet",
	);
	expect(toLatin("Би-2")).toBe("Bi-2");
	expect(toLatin("Ещё Мой Жук ЩИТ")).toBe("Eshchyo Moy Zhuk SHCHIT");
});

test("converts Greek", () => {
	expect(toLatin("Μίκης Θεοδωράκης")).toBe("Mikis Theodorakis");
	expect(toLatin("Ζορμπάς")).toBe("Zorbas");
	expect(toLatin("Που να σου εξηγώ")).toBe("Pou na sou exigo");
});

test("converts Korean the way it is read", () => {
	expect(toLatin("봄날")).toBe("Bomnal");
	expect(toLatin("좋은 날")).toBe("Joeun Nal");
	expect(toLatin("몰라")).toBe("Molla");
	expect(toLatin("한국어")).toBe("Hangugeo");
	expect(toLatin("사랑이")).toBe("Sarangi");
});

test("leaves alone what it would get wrong", () => {
	expect(toLatin("紅蓮華")).toBe("紅蓮華");
	expect(toLatin("アイドル")).toBe("アイドル");
	expect(toLatin("KoЯn")).toBe("KoЯn");
	expect(toLatin("Sigur Rós")).toBe("Sigur Rós");
});
