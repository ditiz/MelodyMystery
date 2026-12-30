import { useAtom, useStore } from "jotai";
import { useRef, useState } from "react";
import {
	type BattleKind,
	battleSize,
	type Contender,
	drawContenders,
	duelAt,
	findContenders,
	MIN_CONTENDERS,
	rankSeats,
} from "@/lib/battle";
import { BATTLE_HITS } from "@/lib/hits";
import { type PlaylistRef, SOURCE_LABELS } from "@/lib/music-source";
import { shuffle } from "@/lib/quizz";
import { createRoster, type Roster } from "@/lib/roster";
import type { SongPlayer } from "@/lib/song-player";
import { type BattleSettings, battleSettingsAtom } from "@/state/game-mode";
import { useSongPlayer } from "./useSongPlayer";

/** Contenders to get ready before they are seen, after the next duel. */
const LOOK_AHEAD = 4;
/** A second click on the same place is not a choice in the next duel. */
const CHOICE_DELAY = 400;
/** For the first duel only: after that, nobody wants to lose their battle. */
const FIRST_DUEL_TIMEOUT = 20_000;

export type BattlePhase =
	| "loading" // fetching the player and the playlist
	| "ready" // waiting for a click to start the music
	| "dueling"
	| "over";

/** A contender, as it is written on its pillar. */
export interface Side {
	seat: number;
	/** Duels won so far. */
	wins: number;
	title: string;
	subtitle: string;
	/** Its name in another alphabet, "(Live)"... */
	detail: string;
	/** Null when nothing of theirs can be played. */
	songId: string | null;
}

export interface Sound {
	songId: string;
	isPlaying: boolean;
}

interface ShownDuel {
	/** Duels won before this one. */
	nbPlayed: number;
	sides: Side[];
}

const countWins = (winners: readonly number[], seat: number) =>
	winners.filter((winner) => winner === seat).length;

export function useBattle(playlist: PlaylistRef, kind: BattleKind) {
	const store = useStore();
	const [settings, setSettings] = useAtom(battleSettingsAtom);
	const { format } = settings;

	/** Everyone who could compete, drawn or not. */
	const contendersRef = useRef<Contender[]>([]);
	const rosterRef = useRef<Roster>(null);
	const soundRef = useRef<Sound>(null);
	/** Number of the last duel asked for: the ones before are out of date. */
	const turnRef = useRef(0);
	const shownAtRef = useRef(0);

	const [phase, setPhase] = useState<BattlePhase>("loading");
	const [size, setSize] = useState(0);
	const [winners, setWinners] = useState<number[]>([]);
	// Stays on screen until the next one is ready
	const [duel, setDuel] = useState<ShownDuel | null>(null);
	const [ranking, setRanking] = useState<Side[]>([]);
	const [sound, setSound] = useState<Sound | null>(null);

	const readSide = async (
		player: SongPlayer,
		roster: Roster,
		seat: number,
		wins: number,
		nbSongs = wins,
	): Promise<Side> => {
		const { contender } = await roster.sit(seat);
		const songId = await roster.songFor(seat, nbSongs);
		const name = await player.getName(songId ?? contender.songIds[0]);
		const [title, subtitle] =
			kind === "artists"
				? [name?.artist, name?.song]
				: [name?.song, name?.artist];

		return {
			seat,
			wins,
			title: title || contender.name,
			subtitle: subtitle ?? "",
			detail: [name?.original, name?.note].filter(Boolean).join(" "),
			songId,
		};
	};

	/** Both sides of the duel that comes after some others. */
	const readDuel = (
		player: SongPlayer,
		roster: Roster,
		nbSeats: number,
		won: readonly number[],
	) =>
		Promise.all(
			(duelAt(format, nbSeats, won)?.seats ?? []).map((seat) =>
				readSide(player, roster, seat, countWins(won, seat)),
			),
		);

	/** Whoever wins, the next duel must be there at once. */
	const prepareNext = (
		player: SongPlayer,
		roster: Roster,
		nbSeats: number,
		won: readonly number[],
	) => {
		for (const seat of duelAt(format, nbSeats, won)?.seats ?? []) {
			readDuel(player, roster, nbSeats, [...won, seat]);
		}

		const nbDuels = won.length + 2;
		const nbSeen = format === "bracket" ? 2 * nbDuels : nbDuels + 1;
		for (let i = nbSeen; i < Math.min(nbSeen + LOOK_AHEAD, nbSeats); i++) {
			readSide(player, roster, i, 0);
		}
	};

	const { containerRef, playerRef, quit, setVolume } = useSongPlayer(
		playlist,
		BATTLE_HITS,
		async (player, songIds) => {
			const songs = await Promise.all(
				songIds.map(async (id) => ({ id, name: await player.readName(id) })),
			);
			if (playerRef.current !== player) return;

			contendersRef.current = findContenders(
				kind,
				shuffle(songs).flatMap(({ id, name }) => (name ? [{ id, name }] : [])),
			);
			draw(player);
		},
	);

	/** Picks who competes. Can be done again until the battle starts. */
	const draw = (player: SongPlayer) => {
		// They may have changed since the last render, while the playlist was loading
		const { format, size: asked } = store.get(battleSettingsAtom);
		const contenders = contendersRef.current;
		const nbSeats = battleSize(format, asked, contenders.length);
		if (!nbSeats) {
			throw new Error(
				`A battle needs at least ${MIN_CONTENDERS} ${kind}, this playlist has fewer`,
			);
		}

		const roster = createRoster({
			...drawContenders(kind, contenders, nbSeats),
			canPlay: player.canPlay,
			changesSong: kind === "artists",
		});
		rosterRef.current = roster;
		// The first duel must be there at once
		for (const seat of duelAt(format, nbSeats, [])?.seats ?? []) {
			readSide(player, roster, seat, 0);
		}
		setSize(nbSeats);
		setPhase("ready");
	};

	const changeSound = (next: Sound | null) => {
		soundRef.current = next;
		setSound(next);
	};

	const listen = async ({ songId }: Side) => {
		const player = playerRef.current;
		if (!player || !songId || soundRef.current?.songId === songId) return;

		const wanted = { songId, isPlaying: false };
		changeSound(wanted);
		const isWanted = () =>
			playerRef.current === player && soundRef.current === wanted;
		try {
			await player.play(songId);
			if (isWanted()) changeSound({ songId, isPlaying: true });
		} catch {
			// Also when another one was asked in the meantime. The button stays there
			// to try again.
			if (isWanted()) changeSound(null);
		}
	};

	/** Shows what comes after these winners: a duel, or the result. */
	const goTo = async (won: number[]) => {
		const player = playerRef.current;
		const roster = rosterRef.current;
		if (!player || !roster) return;

		const turn = ++turnRef.current;
		const isOutdated = () =>
			turn !== turnRef.current || playerRef.current !== player;
		setWinners(won);

		const next = duelAt(format, size, won);
		if (!next) {
			const ranks = await Promise.all(
				// The winner goes on with the song of the final
				rankSeats(format, size, won).map(({ seat, wins }) =>
					readSide(player, roster, seat, wins, Math.max(0, wins - 1)),
				),
			);
			if (isOutdated()) return;
			setRanking(ranks);
			setPhase("over");
			listen(ranks[0]);
			return;
		}

		setPhase("dueling");
		const timer = won.length
			? undefined
			: setTimeout(() => {
					if (isOutdated()) return;
					quit(
						`${SOURCE_LABELS[playlist.source]} is not responding, try again in a moment`,
					);
				}, FIRST_DUEL_TIMEOUT);
		const sides = await readDuel(player, roster, size, won);
		clearTimeout(timer);
		if (isOutdated()) return;

		if (!won.length && sides.every(({ songId }) => !songId)) {
			quit("The songs of this playlist cannot be played here");
			return;
		}

		shownAtRef.current = Date.now();
		setDuel({ nbPlayed: won.length, sides });
		const first = sides[next.first];
		listen(first.songId ? first : sides[1 - next.first]);
		prepareNext(player, roster, size, won);
	};

	const isChoosing = phase === "dueling" && duel?.nbPlayed === winners.length;

	return {
		containerRef,
		phase,
		settings,
		/** Only before it starts: the contenders are drawn again. */
		changeSettings(changed: BattleSettings) {
			setSettings(changed);
			if (playerRef.current && phase === "ready") draw(playerRef.current);
		},
		/** Zero while loading. */
		size,
		winners,
		sides: duel?.sides ?? null,
		/** False while the next duel is getting ready. */
		isChoosing,
		/** The winner first, once it is over. */
		ranking,
		sound,
		setVolume,
		start() {
			// The first song is asked once the duel is ready, maybe after this click
			playerRef.current?.unlock();
			goTo([]);
		},
		listen,
		choose({ seat }: Side) {
			if (!isChoosing || Date.now() - shownAtRef.current < CHOICE_DELAY) return;
			goTo([...winners, seat]);
		},
		undo() {
			if (winners.length) goTo(winners.slice(0, -1));
		},
	};
}
