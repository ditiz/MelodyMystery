import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { RoundResult } from "@/lib/quizz";
import type { RoomGame } from "@/lib/room";
import type { RoomConnection } from "@/lib/room-connection";
import { PlaybackError } from "@/lib/song-player";
import type { RoomMusic } from "./useRoomMusic";

/** Without a sound after this, a click may be what is missing. */
const SOUND_TIMEOUT = 4_000;

/** The round as this device lives it: when it starts, and what is answered. */
export function useRoomRound(
	connection: RoomConnection | null,
	game: RoomGame | null,
	music: RoomMusic,
	hasName: boolean,
) {
	/** The round that has started here. */
	const [begun, setBegun] = useState<{
		roundId: string;
		startedAt: number;
		isSilent: boolean;
	} | null>(null);
	const [chosen, setChosen] = useState<{
		roundId: string;
		choiceId: string;
	} | null>(null);
	/** The round whose song wants a click. */
	const [blockedId, setBlockedId] = useState<string | null>(null);
	const [rounds, setRounds] = useState<(RoundResult & { roundId: string })[]>(
		[],
	);
	/** One for each try: a click can ask again before the first one fails. */
	const tryRef = useRef(0);

	const isHost = !!connection?.isHost;
	const phase = game?.phase ?? "lobby";
	const roundId = game?.roundId ?? null;
	const me = game?.players.find(({ id }) => id === connection?.selfId);
	// The host's device already plays it
	const song = isHost ? null : (game?.song ?? null);

	const hasBegun = !!roundId && begun?.roundId === roundId;
	const choiceId =
		roundId && chosen?.roundId === roundId
			? chosen.choiceId
			: (me?.last?.choiceId ?? null);

	const begin = (isSilent: boolean) => {
		if (roundId) setBegun({ roundId, startedAt: Date.now(), isSilent });
	};

	const listen = async () => {
		if (!song) return;
		const current = ++tryRef.current;
		// Not while the song is loading: another click would start it over
		setBlockedId(null);
		const timer = setTimeout(() => {
			if (tryRef.current === current) setBlockedId(roundId);
		}, SOUND_TIMEOUT);
		try {
			await music.play(song);
			if (tryRef.current === current) begin(false);
		} catch (error) {
			if (tryRef.current !== current) return;
			if (error instanceof PlaybackError && error.reason === "autoplay") {
				setBlockedId(roundId);
			} else {
				// The others hear it: the round goes on without it
				begin(true);
			}
		} finally {
			clearTimeout(timer);
		}
	};

	const start = useEffectEvent(() => {
		if (!song) begin(false);
		else if (music.error) begin(true);
		else listen();
	});
	const canStart = !song || music.isReady || !!music.error;
	// Not while they are still typing their name
	const isSeated = !!me && hasName;
	useEffect(() => {
		if (phase === "guessing" && roundId && canStart && isSeated) start();
	}, [phase, roundId, canStart, isSeated]);

	// The host's device goes from a song to the next by itself
	const isQuiet =
		phase === "lobby" || phase === "over" || (phase === "searching" && !isHost);
	const stop = useEffectEvent(() => {
		tryRef.current++;
		music.stop();
	});
	useEffect(() => {
		if (isQuiet) stop();
	}, [isQuiet]);

	// Any click before the game will do, Join too
	const wantsClick =
		!isHost && game?.speakers === "everyone" && isQuiet && music.isReady;
	const unlock = useEffectEvent(() => music.unlock());
	useEffect(() => {
		if (!wantsClick) return;
		const handleClick = () => unlock();
		document.addEventListener("click", handleClick);
		return () => document.removeEventListener("click", handleClick);
	}, [wantsClick]);

	const keepResult = useEffectEvent(() => {
		const right = game?.choices.find(({ id }) => id === game.answerId);
		if (!right || !roundId) return;
		const { name } = right;
		const points = me?.last?.points ?? 0;
		const correct = me?.last?.choiceId === right.id;
		setRounds((rounds) =>
			rounds.some((round) => round.roundId === roundId)
				? rounds
				: [...rounds, { roundId, name, correct, points }],
		);
	});
	const isNewGame = phase === "searching" && game?.round === 1;
	useEffect(() => {
		if (isNewGame) setRounds([]);
		if (phase === "answered") keepResult();
	}, [phase, isNewGame]);

	const canAnswer =
		phase === "guessing" &&
		hasBegun &&
		!choiceId &&
		!!me &&
		!me.isWatching &&
		!me.hasAnswered;

	return {
		me,
		/** Null until the round starts on this device. */
		startedAt: hasBegun ? begun.startedAt : null,
		/** The song does not play on this device. */
		isSilent: hasBegun && begun.isSilent,
		/** Those to show: none while this device waits for its sound. */
		choices: hasBegun || phase === "answered" ? (game?.choices ?? []) : [],
		choiceId,
		canAnswer,
		answer(id: string) {
			if (!canAnswer || !roundId || !begun) return;
			setChosen({ roundId, choiceId: id });
			connection?.answers
				.set({
					roundId,
					choiceId: id,
					elapsedMs: Math.max(0, Date.now() - begun.startedAt),
				})
				.catch(console.warn);
		},
		/** Set when the sound needs a click on this device. */
		listen:
			phase === "guessing" && !hasBegun && blockedId === roundId
				? listen
				: null,
		/** The rounds of this game that this device has seen. */
		rounds,
	};
}

export type RoomRound = ReturnType<typeof useRoomRound>;
