import { describe, expect, test } from "bun:test";
import { hostOf, isRoomId, newRoomName, roomLink, roomPath } from "./room-link";

const ORIGIN = "https://melody-mystery.vercel.app";
const HOST_ID = "NMAUezxPGQSPntIblZAatf";
const ROOM = `0f3a9c1e~${HOST_ID}`;

describe("isRoomId", () => {
	test("accepts a new name followed by the id of the host", () => {
		expect(isRoomId(`${newRoomName()}~${HOST_ID}`)).toBe(true);
	});

	// Chat apps cut links, and looking for half a room would never end
	test("refuses an id that was cut anywhere", () => {
		for (let length = 0; length < ROOM.length; length++) {
			expect(isRoomId(ROOM.slice(0, length))).toBe(false);
		}
	});

	test("refuses an id with something stuck to its end", () => {
		expect(isRoomId(`${ROOM}.`)).toBe(false);
	});
});

test("two rooms have different names", () => {
	expect(newRoomName()).not.toBe(newRoomName());
});

test("the id of a room says who its host is", () => {
	expect(hostOf(ROOM)).toBe(HOST_ID);
});

describe("roomLink", () => {
	test("is the link of the game, with the room", () => {
		expect(
			roomLink({ source: "youtube", id: "PLabc_-123456" }, ORIGIN, ROOM),
		).toBe(`${ORIGIN}/quizz/PLabc_-123456?room=${ROOM}`);
		expect(roomLink({ source: "deezer", id: "1306931615" }, ORIGIN, ROOM)).toBe(
			`${ORIGIN}/quizz/deezer/1306931615?room=${ROOM}`,
		);
	});

	test("is read back as it was written", () => {
		const link = roomLink({ source: "deezer", id: "13" }, ORIGIN, ROOM);
		expect(new URL(link).searchParams.get("room")).toBe(ROOM);
	});
});

test("a room that does not exist yet has a path too", () => {
	expect(roomPath({ source: "deezer", id: "13" }, "new")).toBe(
		"/quizz/deezer/13?room=new",
	);
});
