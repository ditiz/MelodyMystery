import { type PlaylistRef, playlistPath } from "./music-source";

/** In the address of a room that is about to be opened. */
export const NEW_ROOM = "new";

/** A name, then the id of the host: every browser can check who the host is. */
const ROOM_ID = /^[0-9a-f]{8}~[0-9A-Za-z]{22}$/;

export const newRoomName = () => crypto.randomUUID().slice(0, 8);

export const isRoomId = (text: string) => ROOM_ID.test(text);

export const hostOf = (roomId: string) => roomId.slice(roomId.indexOf("~") + 1);

export const roomPath = (playlist: PlaylistRef, room: string) =>
	`${playlistPath(playlist)}?room=${room}`;

/** What to send to friends to have them in the same game. */
export const roomLink = (playlist: PlaylistRef, origin: string, room: string) =>
	new URL(roomPath(playlist, room), origin).href;
