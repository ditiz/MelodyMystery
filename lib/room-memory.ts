import { ROOM_MEMORY } from "./constants";
import type { Speakers } from "./room";

/** What was chosen the last time, to not ask again. */
export interface RoomMemory {
	/** Empty the first time. */
	name: string;
	speakers: Speakers;
}

export function parseRoomMemory(raw: string | null): RoomMemory {
	let saved: Partial<Record<keyof RoomMemory, unknown>> | null = null;
	try {
		saved = JSON.parse(raw ?? "");
	} catch {
		// Nothing there yet, or not ours
	}
	return {
		name: typeof saved?.name === "string" ? saved.name : "",
		speakers: saved?.speakers === "everyone" ? "everyone" : "host",
	};
}

export const readRoomMemory = () =>
	parseRoomMemory(localStorage.getItem(ROOM_MEMORY));

export const saveRoomMemory = (changed: Partial<RoomMemory>) =>
	localStorage.setItem(
		ROOM_MEMORY,
		JSON.stringify({ ...readRoomMemory(), ...changed }),
	);
