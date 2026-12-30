import type { FoundSong, SearchFailure } from "./next-song";
import {
	backToLobby,
	changePlaylist,
	changeSpeakers,
	endGame,
	leaveGame,
	nextRound,
	type RoomAnswer,
	type RoomGame,
	type RoomPlaylist,
	type Speakers,
	seatPlayer,
	showAnswer,
	startGame,
	startRound,
	takeAnswer,
	waitedFor,
} from "./room";

interface RefereeOptions {
	/** Only called when something changes. */
	send: (game: RoomGame) => void;
	/** Plays a song on the host's device. */
	findSong: (
		isOutdated: () => boolean,
	) => Promise<FoundSong | SearchFailure | null>;
	/** Why no song plays, for the host only. Null once it is over. */
	onTrouble: (trouble: SearchFailure | null) => void;
}

/**
 * Leads a room, game after game, on the host's device. It is the only one who
 * knows the answer before it is shown.
 */
export function createReferee(
	opened: RoomGame,
	{ send, findSong, onTrouble }: RefereeOptions,
) {
	let game = opened;
	let answerId = "";
	let answers: Record<string, RoomAnswer> = {};
	/** One for each search: the game may be stopped before it ends. */
	let turn = 0;

	const change = (next: RoomGame) => {
		if (next === game) return;
		game = next;
		send(game);
	};

	const show = () => {
		if (game.phase === "guessing") change(showAnswer(game, answerId, answers));
	};
	const showOnceAllAnswered = () => {
		if (!waitedFor(game).length) show();
	};

	const search = async () => {
		const current = ++turn;
		const isOutdated = () => turn !== current;

		onTrouble(null);
		const found = await findSong(isOutdated);
		if (isOutdated()) return;
		if (!found || typeof found === "string") {
			onTrouble(found ?? "timeout");
			return;
		}

		answerId = found.answerId;
		answers = {};
		change(
			startRound(game, {
				roundId: crypto.randomUUID().slice(0, 8),
				choices: found.choices,
				song:
					game.speakers === "everyone"
						? { id: answerId, start: found.start }
						: null,
			}),
		);
	};

	const stop = () => {
		turn++;
		onTrouble(null);
		change(backToLobby(game));
	};

	send(game);

	return {
		seat: (id: string, name: string) => change(seatPlayer(game, id, name)),
		leave(id: string) {
			change(leaveGame(game, id));
			showOnceAllAnswered();
		},
		answer(id: string, answer: RoomAnswer) {
			if (answer.roundId !== game.roundId) return;
			const next = takeAnswer(game, id);
			if (next === game) return;
			answers[id] = answer;
			change(next);
			showOnceAllAnswered();
		},

		changeSpeakers: (speakers: Speakers) =>
			change(changeSpeakers(game, speakers)),
		/** Everyone is back in the lobby, for a game on another playlist. */
		changePlaylist(playlist: RoomPlaylist) {
			stop();
			change(changePlaylist(game, playlist));
		},

		/** To call in a click, like all those that play a song. */
		start(nbRound: number) {
			change(startGame(game, nbRound));
			return search();
		},
		/** Again, after a trouble. */
		search,
		/** Those who have not answered miss the round. */
		showAnswer: show,
		async next() {
			if (game.phase !== "answered") return;
			if (game.round >= game.nbRound) {
				change(endGame(game));
				return;
			}
			change(nextRound(game));
			await search();
		},
		stop,
	};
}

export type Referee = ReturnType<typeof createReferee>;
