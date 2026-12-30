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
	phase: "lobby";
	speakers: Speakers;
	/** Playlists that are not presets only have a name on the host's device. */
	playlistName: string;
	/** The host first, then in the order they came. */
	players: RoomPlayer[];
}

/** Every browser is linked to all the others. */
export const MAX_PLAYERS = 8;
export const MAX_NAME = 20;

export const cleanName = (text: string) =>
	[...text.trim().replace(/\s+/g, " ")].slice(0, MAX_NAME).join("").trim();

/** Profiles come from the browsers of others, who can send anything. */
export function isProfile(value: unknown): value is Profile {
	const name = (value as Partial<Profile> | null)?.name;
	return typeof name === "string" && name !== "" && cleanName(name) === name;
}

export const openGame = (
	host: RoomPlayer,
	speakers: Speakers,
	playlistName: string,
): RoomGame => ({ phase: "lobby", speakers, playlistName, players: [host] });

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
