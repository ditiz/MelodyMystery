import type { PlaylistRef } from "./music-source";
import { type Choice, scoreFor } from "./quizz";

/** Who plays the music: the host for the whole room, or every device. */
export type Speakers = "host" | "everyone";

/** What a player says about themselves. */
export interface Profile {
	name: string;
}

/** What a player says to find the song. It counts once, for its round. */
export interface RoomAnswer {
	roundId: string;
	choiceId: string;
	/** Counted by each device from the start of its own round. */
	elapsedMs: number;
}

export interface RoomPlayer extends Profile {
	/** The same for as long as they use the same browser. */
	id: string;
	/** Has left during the game, with their points. */
	isAway: boolean;
	/** Came during the round: plays from the next one. */
	isWatching: boolean;
	hasAnswered: boolean;
	points: number;
	nbFound: number;
	/** Once the answer is shown. Null for those who did not answer. */
	last: { choiceId: string; points: number } | null;
}

export interface RoomPlaylist extends PlaylistRef {
	/** Those that are not presets only have a name on the host's device. */
	name: string;
}

export type RoomPhase =
	| "lobby" // between games
	| "searching" // the host looks for a song that plays
	| "guessing"
	| "answered"
	| "over"; // the scoreboard, until the next game

/**
 * A game with friends, as everyone sees it. Only the host changes it, and it is
 * sent to all the others each time: keep it small, and return the same value
 * when nothing changes.
 */
export interface RoomGame {
	phase: RoomPhase;
	speakers: Speakers;
	playlist: RoomPlaylist;
	/** The host first, then in the order they came. */
	players: RoomPlayer[];
	/** From 1. */
	round: number;
	nbRound: number;
	/** Never the same twice in a room, whatever the number of games. */
	roundId: string | null;
	choices: Choice[];
	/** Null until everyone can see it. */
	answerId: string | null;
	/** What each device plays, when they all do. */
	song: RoomSong | null;
}

export interface RoomSong {
	id: string;
	/** In seconds. */
	start: number;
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

/** Longer than any id of a song. */
const MAX_ID = 64;

export function isRoomAnswer(value: unknown): value is RoomAnswer {
	const { roundId, choiceId, elapsedMs } = (value ?? {}) as Partial<RoomAnswer>;
	return (
		typeof roundId === "string" &&
		typeof choiceId === "string" &&
		choiceId.length <= MAX_ID &&
		Number.isFinite(elapsedMs) &&
		Number(elapsedMs) >= 0
	);
}

const newPlayer = ({ id, name }: Pick<RoomPlayer, "id" | "name">) => ({
	id,
	name,
	isAway: false,
	isWatching: false,
	hasAnswered: false,
	points: 0,
	nbFound: 0,
	last: null,
});

const NO_ROUND = { roundId: null, choices: [], answerId: null, song: null };

export const openGame = (
	host: Pick<RoomPlayer, "id" | "name">,
	speakers: Speakers,
	playlist: RoomPlaylist,
): RoomGame => ({
	...NO_ROUND,
	phase: "lobby",
	speakers,
	playlist,
	players: [newPlayer(host)],
	round: 0,
	nbRound: 0,
});

export const changeSpeakers = (game: RoomGame, speakers: Speakers): RoomGame =>
	game.speakers === speakers ? game : { ...game, speakers };

export const changePlaylist = (
	game: RoomGame,
	playlist: RoomPlaylist,
): RoomGame => ({ ...game, playlist });

const changePlayer = (
	game: RoomGame,
	id: string,
	changed: Partial<RoomPlayer>,
): RoomGame => ({
	...game,
	players: game.players.map((p) => (p.id === id ? { ...p, ...changed } : p)),
});

/** Someone who comes in, comes back, or has changed their name. */
export function seatPlayer(game: RoomGame, id: string, name: string): RoomGame {
	const seated = game.players.find((player) => player.id === id);
	if (seated?.name === name && !seated.isAway) return game;
	if (seated) return changePlayer(game, id, { name, isAway: false });

	const isWatching = game.phase === "guessing" || game.phase === "answered";
	const player = { ...newPlayer({ id, name }), isWatching };
	return { ...game, players: [...game.players, player] };
}

/** Their points stay on the scoreboard until the next game. */
export function leaveGame(game: RoomGame, id: string): RoomGame {
	const seated = game.players.find((player) => player.id === id);
	if (!seated || seated.isAway) return game;
	return game.phase === "lobby"
		? { ...game, players: game.players.filter((p) => p !== seated) }
		: changePlayer(game, id, { isAway: true });
}

/** From zero, with those who are still there. */
const startOver = (game: RoomGame): RoomGame => ({
	...game,
	...NO_ROUND,
	players: game.players.filter((p) => !p.isAway).map(newPlayer),
});

export const startGame = (game: RoomGame, nbRound: number): RoomGame => ({
	...startOver(game),
	phase: "searching",
	round: 1,
	nbRound,
});

export const backToLobby = (game: RoomGame): RoomGame => ({
	...startOver(game),
	phase: "lobby",
	round: 0,
});

export const nextRound = (game: RoomGame): RoomGame => ({
	...game,
	...NO_ROUND,
	phase: "searching",
	round: game.round + 1,
	players: game.players.map((player) => ({
		...player,
		isWatching: false,
		hasAnswered: false,
		last: null,
	})),
});

export const startRound = (
	game: RoomGame,
	round: { roundId: string; choices: Choice[]; song: RoomSong | null },
): RoomGame => ({ ...game, ...round, phase: "guessing" });

/** Those who can still answer. The round goes on until there are none. */
export const waitedFor = (game: RoomGame) =>
	game.phase === "guessing"
		? game.players.filter((p) => !p.isAway && !p.isWatching && !p.hasAnswered)
		: [];

/** The others see that they have answered, not what. */
export const takeAnswer = (game: RoomGame, id: string): RoomGame =>
	waitedFor(game).some((player) => player.id === id)
		? changePlayer(game, id, { hasAnswered: true })
		: game;

/** @param answers by player. Those who did not answer miss the round. */
export const showAnswer = (
	game: RoomGame,
	answerId: string,
	answers: Record<string, RoomAnswer>,
): RoomGame => ({
	...game,
	phase: "answered",
	answerId,
	players: game.players.map((player) => {
		const answer = answers[player.id];
		if (!answer) return player;

		const isRight = answer.choiceId === answerId;
		const points = isRight ? scoreFor(answer.elapsedMs) : 0;
		return {
			...player,
			points: player.points + points,
			nbFound: player.nbFound + Number(isRight),
			last: { choiceId: answer.choiceId, points },
		};
	}),
});

export const endGame = (game: RoomGame): RoomGame => ({
	...game,
	...NO_ROUND,
	phase: "over",
	players: game.players.map((player) => ({ ...player, isWatching: false })),
});

/** The best first. Those with the same points share a rank. */
export const rankPlayers = ({ players }: RoomGame) =>
	players
		.toSorted((a, b) => b.points - a.points)
		.map((player) => ({
			...player,
			rank: 1 + players.filter((p) => p.points > player.points).length,
		}));
