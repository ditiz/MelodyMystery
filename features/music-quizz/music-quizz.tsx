"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import Loader from "@/components/ui/Loader";
import { useQuizz } from "@/hooks/useQuizz";
import { DEFAULT_VOLUME } from "@/hooks/useSongPlayer";
import { HAS_ROOMS } from "@/lib/constants";
import type { MusicSource } from "@/lib/music-source";
import { NEW_ROOM, roomPath } from "@/lib/room-link";
import Answers from "./answers";
import DeezerCredit from "./deezer-credit";
import GameIntro from "./game-intro";
import GameProgress from "./game-progress";
import NbRoundInput from "./nb-round-input";
import NextButton from "./next-button";
import Readout from "./readout";
import VolumeControl from "./volume-control";

// A game played alone does not need any of it
const Room = dynamic(() => import("@/features/room/room"), {
	ssr: false,
	loading: () => (
		<div className="grid flex-1 place-items-center">
			<Loader className="h-16 *:w-4" />
		</div>
	),
});

interface MusicQuizzProps {
	source: MusicSource;
	playlistId: string;
}

const SoloQuizz = ({ source, playlistId }: MusicQuizzProps) => {
	const quizz = useQuizz({ source, id: playlistId });
	const { phase, question, choiceId, answer } = quizz;
	const isWaiting = phase === "loading" || phase === "ready";

	// The answers are numbered: 1 to 4 on the keyboard
	useEffect(() => {
		if (phase !== "guessing" || !question) return;

		const handleKey = (event: KeyboardEvent) => {
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			const choice = question.choices[Number(event.key) - 1];
			if (choice) answer(choice.id);
		};
		window.addEventListener("keydown", handleKey);
		return () => window.removeEventListener("keydown", handleKey);
	});

	return (
		<article className="gutter flex flex-1 flex-col">
			<div className="flex min-h-12 items-center justify-between gap-3 sm:gap-4 lg:gap-8">
				<GameProgress round={quizz.round} nbRound={quizz.nbRound} />
				{source === "deezer" ? <DeezerCredit /> : null}
				<VolumeControl
					defaultVolume={DEFAULT_VOLUME}
					onChange={quizz.setVolume}
				/>
			</div>

			{isWaiting ? (
				<GameIntro
					playlist={{ source, id: playlistId }}
					rules="A song plays. Find its title among four, as fast as you can."
					settings={quizz.round === 1 ? <NbRoundInput /> : null}
					actions={
						HAS_ROOMS && quizz.round === 1 ? (
							<Button asChild size="lg" variant="secondary">
								<Link href={roomPath({ source, id: playlistId }, NEW_ROOM)}>
									Play with friends
								</Link>
							</Button>
						) : null
					}
					controls="Answer with the mouse or keys 1 to 4."
					isLoading={phase === "loading"}
					isResuming={quizz.round > 1}
					onStart={quizz.start}
				/>
			) : (
				<div className="flex flex-1 flex-col gap-4 pb-4 lg:grid lg:grid-cols-[1fr_auto] lg:grid-rows-[auto_1fr] lg:gap-6 lg:pb-0">
					<Readout question={question} choiceId={choiceId} />
					{/* Its room is kept, or the answers would move under the finger */}
					<div className="pointer-events-none min-h-14 self-end *:pointer-events-auto max-lg:sticky max-lg:bottom-4 max-lg:z-10 max-lg:order-last max-lg:self-stretch">
						{choiceId ? (
							<NextButton
								isLast={quizz.round >= quizz.nbRound}
								onClick={quizz.next}
							/>
						) : null}
					</div>
					<Answers question={question} choiceId={choiceId} onChoose={answer} />
				</div>
			)}

			{/* The title and the video would give the answer away */}
			<div ref={quizz.containerRef} className="offstage" inert />
		</article>
	);
};

/** Alone, or with friends when the address has a room. */
const MusicQuizz = ({ source, playlistId }: MusicQuizzProps) => {
	const isRoom = useSearchParams().has("room");

	return HAS_ROOMS && isRoom ? (
		<Room playlist={{ source, id: playlistId }} />
	) : (
		<SoloQuizz source={source} playlistId={playlistId} />
	);
};

export default MusicQuizz;
