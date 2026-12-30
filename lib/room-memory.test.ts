import { expect, test } from "bun:test";
import { parseRoomMemory } from "./room-memory";

test("remembers the name and who plays the music", () => {
	const memory = { name: "Léa", speakers: "everyone" } as const;
	expect(parseRoomMemory(JSON.stringify(memory))).toEqual(memory);
});

test.each([null, "", "{", "null", "3", '{"name":3,"speakers":"nobody"}'])(
	"starts from nothing with %p",
	(raw) => {
		expect(parseRoomMemory(raw)).toEqual({ name: "", speakers: "host" });
	},
);
