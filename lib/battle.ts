import { shuffle } from "./quizz";
import { type SongName, squash } from "./song-title";

export type BattleKind = "artists" | "songs";
export type BattleFormat = "bracket" | "winner-stays";

export const BATTLE_SIZES = [8, 16, 32] as const;
export type BattleSize = (typeof BATTLE_SIZES)[number];

export const MIN_CONTENDERS = 4;
/** The winner, the finalist and the two semi-finalists. */
const NB_RANKED = 4;

const NOBODY = new Set(["variousartists", "multiinterpretes"]);

export interface Contender {
	name: string;
	/** Songs of the artist, or versions of the song. */
	songIds: string[];
}

export interface Duel {
	/** The left one, then the right one. */
	seats: readonly [number, number];
	/** Side of the one that plays first. */
	first: 0 | 1;
}

const groupKey = (kind: BattleKind, { artist, song }: SongName) => {
	// Some artists have no letters in their name: "!!!"
	const who = squash(artist) || artist;
	if (kind === "songs") return `${who}/${squash(song) || song}`;
	return NOBODY.has(who) ? "" : who;
};

/** Everyone a playlist can bring to a battle. */
export function findContenders(
	kind: BattleKind,
	songs: readonly { id: string; name: SongName }[],
): Contender[] {
	const byKey = new Map<string, Contender>();

	for (const { id, name } of songs) {
		const key = groupKey(kind, name);
		if (!key) continue;

		const contender = byKey.get(key);
		if (contender) contender.songIds.push(id);
		else {
			byKey.set(key, {
				name: kind === "artists" ? name.artist : name.song,
				songIds: [id],
			});
		}
	}

	return [...byKey.values()];
}

/** How many will compete. Zero when the playlist does not have enough. */
export function battleSize(
	format: BattleFormat,
	asked: number,
	available: number,
) {
	const most = Math.min(asked, available);
	if (most < MIN_CONTENDERS) return 0;
	return format === "bracket" ? 2 ** Math.floor(Math.log2(most)) : most;
}

/**
 * Seats contenders at random. An artist with more songs has more chances to be
 * there, not a better seat.
 */
export function drawContenders(
	kind: BattleKind,
	contenders: readonly Contender[],
	size: number,
) {
	const drawn = contenders
		.map((contender) => {
			const weight = kind === "artists" ? contender.songIds.length : 1;
			return { contender, luck: Math.random() ** (1 / weight) };
		})
		.sort((a, b) => b.luck - a.luck)
		.map(({ contender }) => contender);

	return { seated: shuffle(drawn.slice(0, size)), spares: drawn.slice(size) };
}

/**
 * The duel to play after those that were won, or null when it is over. Seats
 * are numbers from 0, and a battle is nothing more than its list of winners.
 */
export function duelAt(
	format: BattleFormat,
	size: number,
	winners: readonly number[],
): Duel | null {
	const nbPlayed = winners.length;
	if (nbPlayed >= size - 1) return null;

	if (format === "bracket") {
		// Winners queue behind the others, which makes the next stages
		const queue = [...Array(size).keys(), ...winners];
		return { seats: [queue[2 * nbPlayed], queue[2 * nbPlayed + 1]], first: 0 };
	}

	const seats: [number, number] = [0, 1];
	let first: 0 | 1 = 0;
	winners.forEach((winner, i) => {
		first = seats[0] === winner ? 1 : 0;
		seats[first] = i + 2;
	});
	return { seats, first };
}

const STAGES: Record<number, string> = {
	2: "Final",
	4: "Semi-final",
	8: "Quarter-final",
};

/** Where a bracket is after some duels. */
export function stageAt(size: number, nbPlayed: number) {
	let nbLeft = size;
	// Once the final is won, there is nothing after it
	let duel = Math.min(nbPlayed + 1, size - 1);
	while (duel > nbLeft / 2) {
		duel -= nbLeft / 2;
		nbLeft /= 2;
	}
	return {
		name: STAGES[nbLeft] ?? `Last ${nbLeft}`,
		duel,
		nbDuels: nbLeft / 2,
	};
}

/** The winner, then the best of the others. */
export function rankSeats(
	format: BattleFormat,
	size: number,
	winners: readonly number[],
) {
	const winner = winners[winners.length - 1];

	// From the last one to lose to the first
	const losers = winners
		.map((_, i) => {
			const duel = duelAt(format, size, winners.slice(0, i));
			return duel?.seats.find((seat) => seat !== winners[i]) ?? 0;
		})
		.reverse();

	const winsOf = (seat: number) => winners.filter((w) => w === seat).length;
	const others = losers.map((seat) => ({ seat, wins: winsOf(seat) }));

	// Nobody knows who was second when the winner stays
	const best =
		format === "bracket"
			? others
			: others.filter(({ wins }) => wins > 0).sort((a, b) => b.wins - a.wins);

	return [{ seat: winner, wins: winsOf(winner) }, ...best].slice(0, NB_RANKED);
}
