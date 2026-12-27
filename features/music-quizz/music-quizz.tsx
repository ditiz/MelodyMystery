"use client";

import { Button } from "@/components/ui/button";
import Loader from "@/components/ui/Loader";
import { DEFAULT_VOLUME, useQuizz } from "@/hooks/useQuizz";
import Choices from "./choices";
import DisplayScore from "./display-score";
import Result from "./result";
import VolumeControl from "./volume-control";

const MusicQuizz = ({ playlistId }: { playlistId: string }) => {
	const quizz = useQuizz(playlistId);
	const { phase, question, choiceId } = quizz;

	return (
		<article className="flex flex-col items-center gap-6">
			{phase !== "loading" ? (
				<section className="flex gap-6 items-center">
					<DisplayScore round={quizz.round} nbRound={quizz.nbRound} />
					<VolumeControl
						defaultVolume={DEFAULT_VOLUME}
						onChange={quizz.setVolume}
					/>
				</section>
			) : null}

			{phase === "loading" || phase === "searching" ? (
				<Loader className="h-16 w-16" />
			) : null}

			{question ? (
				<Choices
					choices={question.choices}
					answerId={question.answerId}
					choiceId={choiceId}
					onChoose={quizz.answer}
				/>
			) : null}

			{question && choiceId ? (
				<Result
					choices={question.choices}
					answerId={question.answerId}
					choiceId={choiceId}
				/>
			) : null}

			{phase === "ready" ? <Button onClick={quizz.start}>Start</Button> : null}
			{phase === "answered" ? <Button onClick={quizz.next}>Next</Button> : null}

			{/* The title and the video would give the answer away */}
			<div ref={quizz.containerRef} className="hidden" />
		</article>
	);
};

export default MusicQuizz;
