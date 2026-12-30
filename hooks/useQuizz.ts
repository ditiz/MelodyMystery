import { useAtomValue, useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BLIND_TEST_HITS } from "@/lib/hits";
import { type PlaylistRef, SOURCE_LABELS } from "@/lib/music-source";
import { findNextSong, type LoadedPlaylist } from "@/lib/next-song";
import { isForOneArtist } from "@/lib/playlist-presets";
import { type Choice, createSongQueue, scoreFor } from "@/lib/quizz";
import { nbRoundAtom, playlistAtom, roundsAtom } from "@/state/music-quizz";
import { useSongPlayer } from "./useSongPlayer";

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

	const loadedRef = useRef<LoadedPlaylist>(null);

	const [phase, setPhase] = useState<QuizzPhase>("loading");
	const [round, setRound] = useState(1);
	const [question, setQuestion] = useState<Question | null>(null);
	const [choiceId, setChoiceId] = useState<string | null>(null);

	const { containerRef, playerRef, quit, setVolume } = useSongPlayer(
		{ source, id: playlistId },
		BLIND_TEST_HITS,
		(player, songIds) => {
			loadedRef.current = {
				player,
				songIds,
				queue: createSongQueue(songIds),
				isForOneArtist: isForOneArtist({ source, id: playlistId }),
			};
			setPhase("ready");
		},
	);

	useEffect(() => {
		setPlaylist({ source, id: playlistId });
		setRounds([]);
	}, [source, playlistId, setPlaylist, setRounds]);

	const playNextSong = async () => {
		const player = playerRef.current;
		if (!player || !loadedRef.current) return;

		setPhase("searching");
		setQuestion(null);
		setChoiceId(null);

		const found = await findNextSong(
			loadedRef.current,
			() => playerRef.current !== player,
		);
		if (!found) return;

		if (found === "autoplay") {
			// The next click will play it
			setPhase("ready");
		} else if (found === "timeout") {
			quit(`${SOURCE_LABELS[source]} is not responding, try again in a moment`);
		} else if (found === "no-choices") {
			quit("Could not find 4 songs to choose from in this playlist");
		} else {
			setQuestion({ ...found, startedAt: Date.now() });
			setPhase("guessing");
		}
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
		setVolume,
	};
}
