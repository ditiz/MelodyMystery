import type { Contender } from "./battle";

/** Songs to try before giving the seat to someone else. */
const MAX_TRIES = 4;

export interface Seat {
	contender: Contender;
	/** Null when nothing plays and nobody could replace them. */
	songId: string | null;
}

interface RosterOptions {
	seated: readonly Contender[];
	/** Who comes instead of those that cannot be played, in order. */
	spares: readonly Contender[];
	canPlay: (songId: string) => Promise<boolean>;
	/** Play something else when a contender comes back. */
	changesSong: boolean;
}

/**
 * Who sits where in a battle. Nothing says beforehand that a song plays, so a
 * seat is only given once one does. Ask early: it can take seconds.
 */
export function createRoster({
	seated,
	spares,
	canPlay,
	changesSong,
}: RosterOptions) {
	const waiting = [...spares];
	const seats = new Map<number, Promise<Seat>>();

	const findSong = async ({ songIds }: Contender) => {
		for (const id of songIds.slice(0, MAX_TRIES)) {
			if (await canPlay(id)) return id;
		}
		return null;
	};

	const fill = async (index: number): Promise<Seat> => {
		let contender: Contender | undefined = seated[index];
		while (contender) {
			const songId = await findSong(contender);
			if (songId) return { contender, songId };
			contender = waiting.shift();
		}
		return { contender: seated[index], songId: null };
	};

	const sit = (index: number) => {
		const seat = seats.get(index) ?? fill(index);
		seats.set(index, seat);
		return seat;
	};

	return {
		sit,

		/** What a contender plays after winning some duels. */
		async songFor(index: number, nbWins: number) {
			const { contender, songId } = await sit(index);
			if (!songId || !changesSong) return songId;

			const { songIds } = contender;
			const next = songIds[(songIds.indexOf(songId) + nbWins) % songIds.length];
			return next === songId || (await canPlay(next)) ? next : songId;
		},
	};
}

export type Roster = ReturnType<typeof createRoster>;
