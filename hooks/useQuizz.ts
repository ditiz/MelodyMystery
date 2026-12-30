import { useAtomValue, useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createDeezerPlayer } from "@/lib/deezer-player";
import { type PlaylistRef, SOURCE_LABELS } from "@/lib/music-source";
import { buildChoices, type Choice, scoreFor, shuffle } from "@/lib/quizz";
import { PlaybackError, type SongPlayer } from "@/lib/song-player";
import { createYoutubePlayer } from "@/lib/youtube-player";
import {
	errorsAtom,
	nbRoundAtom,
	playlistAtom,
	roundsAtom,
} from "@/state/music-quizz";

export const DEFAULT_VOLUME = 50;

const CREATE_PLAYER = {
	youtube: createYoutubePlayer,
	deezer: createDeezerPlayer,
};

/** Give up after this many bad songs in a row, rather than load forever. */
const MAX_TIMEOUTS = 2;
const MAX_WITHOUT_CHOICES = 3;

export type QuizzPhase =
	| "loading" // fetching the player and the playlist
	| "ready" // waiting for a click to start the music
	| "searching" // looking for a song that plays
	| "guessing"
	| "answered";

export interface Question {
	answerId: string;
	choices: Choice[];
	startedAt: number;
}

export function useQuizz({ source, id: playlistId }: PlaylistRef) {
	const router = useRouter();
	const nbRound = useAtomValue(nbRoundAtom);
	const setPlaylist = useSetAtom(playlistAtom);
	const setRounds = useSetAtom(roundsAtom);
	const setErrors = useSetAtom(errorsAtom);

	const containerRef = useRef<HTMLDivElement>(null);
	const playerRef = useRef<SongPlayer>(null);
	const playlistRef = useRef<string[]>([]);
	const queueRef = useRef<string[]>([]);

	const [phase, setPhase] = useState<QuizzPhase>("loading");
	const [round, setRound] = useState(1);
	const [question, setQuestion] = useState<Question | null>(null);
	const [choiceId, setChoiceId] = useState<string | null>(null);

	const quit = useCallback(
		(message: string) => {
			setErrors([{ type: "destructive", message }]);
			router.push("/");
		},
		[router, setErrors],
	);

	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

		let left = false;
		let player: SongPlayer | undefined;

		const setup = async () => {
			player = await CREATE_PLAYER[source](container);
			if (left) {
				player.destroy();
				return;
			}

			player.setVolume(DEFAULT_VOLUME);
			const ids = [...new Set(await player.loadPlaylist(playlistId))];
			if (left) return;

			playerRef.current = player;
			playlistRef.current = ids;
			queueRef.current = shuffle(ids);
			setPhase("ready");
		};

		setPlaylist({ source, id: playlistId });
		setRounds([]);
		setErrors([]);
		setup().catch((error: Error) => {
			if (!left) quit(error.message);
		});

		return () => {
			left = true;
			playerRef.current = null;
			player?.destroy();
			container.replaceChildren();
		};
	}, [source, playlistId, quit, setErrors, setPlaylist, setRounds]);

	/** Go through the shuffled playlist until a song plays. */
	const playNextSong = async () => {
		const player = playerRef.current;
		if (!player) return;

		setPhase("searching");
		setQuestion(null);
		setChoiceId(null);

		// More rounds than songs: go around again
		if (queueRef.current.length === 0) {
			queueRef.current = shuffle(playlistRef.current);
		}

		let timeouts = 0;
		let withoutChoices = 0;

		while (queueRef.current.length > 0) {
			const answerId = queueRef.current[0];

			try {
				const [choices] = await Promise.all([
					buildChoices(answerId, playlistRef.current, player.getName),
					player.play(answerId),
				]);
				if (playerRef.current !== player) return;

				queueRef.current.shift();
				if (!choices) {
					withoutChoices++;
					if (withoutChoices === MAX_WITHOUT_CHOICES) break;
					continue;
				}

				setQuestion({ answerId, choices, startedAt: Date.now() });
				setPhase("guessing");
				return;
			} catch (error) {
				if (playerRef.current !== player) return;

				if (error instanceof PlaybackError && error.reason === "autoplay") {
					// Keep the song in the queue, the next click will play it
					setPhase("ready");
					return;
				}

				if (error instanceof PlaybackError && error.reason === "timeout") {
					timeouts++;
					if (timeouts === MAX_TIMEOUTS) {
						quit(
							`${SOURCE_LABELS[source]} is not responding, try again in a moment`,
						);
						return;
					}
				}

				// This one will not play here, try the next
				queueRef.current.shift();
			}
		}

		quit("Could not find 4 songs to choose from in this playlist");
	};

	const answer = (id: string) => {
		if (phase !== "guessing" || !question) return;

		const right = question.choices.find((c) => c.id === question.answerId);
		if (!right) return;

		const correct = id === right.id;
		const points = correct ? scoreFor(Date.now() - question.startedAt) : 0;

		setChoiceId(id);
		setPhase("answered");
		setRounds((rounds) => [...rounds, { name: right.name, correct, points }]);
	};

	const next = () => {
		if (round >= nbRound) {
			router.push("/quizz/result");
			return;
		}
		setRound(round + 1);
		playNextSong();
	};

	return {
		containerRef,
		phase,
		round,
		nbRound,
		question,
		choiceId,
		start: playNextSong,
		answer,
		next,
		setVolume: (volume: number) => playerRef.current?.setVolume(volume),
	};
}
