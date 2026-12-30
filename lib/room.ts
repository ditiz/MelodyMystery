/** Who plays the music: the host for the whole room, or every device. */
export type Speakers = "host" | "everyone";

/** What a player says about themselves. */
export interface Profile {
	name: string;
}

export interface RoomPlayer extends Profile {
	/** The same for as long as they use the same browser. */
	id: string;
}

/**
 * A game with friends, as everyone sees it. Only the host changes it, and it is
 * sent to all the others each time: keep it small, and return the same value
 * when nothing changes.
 */
export interface RoomGame {
	speakers: Speakers;
	/** Playlists that are not presets only have a name on the host's device. */
	playlistName: string;
	/** The host first, then in the order they came. */
	players: RoomPlayer[];
}

/** Every browser is linked to all the others. */
export const MAX_PLAYERS = 8;
export const MAX_NAME = 20;

/** They turn the text around the name upside down. */
const DIRECTIONS = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
/** Spaces, joiners and blank letters are not. */
const VISIBLE = /[^\s\p{C}\p{M}\u115f\u1160\u2800\u3164\uffa0]/u;

/** Empty when nothing of it can be seen. */
export function cleanName(text: string) {
	const line = text.replace(DIRECTIONS, "").replace(/[\s\p{Cc}]+/gu, " ");
	const name = [...line.trim()].slice(0, MAX_NAME).join("").trim();
	return VISIBLE.test(name) ? name : "";
}

/** Profiles come from the browsers of others, who can send anything. */
export function isProfile(value: unknown): value is Profile {
	const name = (value as Partial<Profile> | null)?.name;
	return typeof name === "string" && name !== "" && cleanName(name) === name;
}

export const openGame = (
	host: RoomPlayer,
	speakers: Speakers,
	playlistName: string,
): RoomGame => ({ speakers, playlistName, players: [host] });

export const changeSpeakers = (game: RoomGame, speakers: Speakers): RoomGame =>
	game.speakers === speakers ? game : { ...game, speakers };

/** Someone who comes in, or who has changed their name. */
export function seatPlayer(game: RoomGame, id: string, name: string): RoomGame {
	const seated = game.players.find((player) => player.id === id);
	if (seated?.name === name) return game;

	return {
		...game,
		players: seated
			? game.players.map((p) => (p === seated ? { ...p, name } : p))
			: [...game.players, { id, name }],
	};
}

export function removePlayer(game: RoomGame, id: string): RoomGame {
	const players = game.players.filter((player) => player.id !== id);
	return players.length === game.players.length ? game : { ...game, players };
}
