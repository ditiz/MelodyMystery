import { useEffect, useState } from "react";
import Lettering from "@/components/lettering";
import type { Question } from "@/hooks/useQuizz";
import { PIGMENTS } from "@/lib/pigments";
import { MAX_POINTS, scoreFor } from "@/lib/quizz";
import type { SongName } from "@/lib/song-title";

const BOX = { width: 150, height: 100, gap: 3 };

/** Points a right answer would give now. Stops at the answer. */
export function usePointsLeft(
	startedAt: number | null | undefined,
	isAnswered: boolean,
) {
	const [points, setPoints] = useState(MAX_POINTS);

	useEffect(() => {
		if (!startedAt) {
			setPoints(MAX_POINTS);
			return;
		}
		if (isAnswered) return;

		const update = () => setPoints(scoreFor(Date.now() - startedAt));
		update();
		const timer = setInterval(update, 200);
		return () => clearInterval(timer);
	}, [startedAt, isAnswered]);

	return points;
}

export const sayName = ({ artist, song }: SongName) =>
	artist ? `${song} by ${artist}` : song;

interface ReadoutViewProps {
	points: number;
	/** The color of the right answer, for those who found it. */
	ink?: string;
	title: string;
	text: string;
}

export const ReadoutView = ({
	points,
	ink = "currentColor",
	title,
	text,
}: ReadoutViewProps) => (
	<section className="flex min-h-24 min-w-0 items-end gap-5 md:min-h-32 md:gap-9 lg:min-h-44 short:min-h-28">
		<Lettering
			lines={[String(points)]}
			box={BOX}
			wave="climb"
			inks={[ink]}
			className="w-28 shrink-0 md:w-48 lg:w-64 short:w-42"
		/>
		<div className="min-w-0" aria-live="polite">
			<h1 className="headline text-2xl md:text-4xl lg:text-5xl xl:text-6xl short:text-4xl">
				{title}
			</h1>
			<p className="mt-1 line-clamp-2 text-pretty text-muted-foreground text-sm leading-snug md:text-lg lg:mt-3 lg:text-xl short:mt-1.5 short:text-lg">
				{text}
			</p>
		</div>
	</section>
);

interface ReadoutProps {
	question: Question | null;
	choiceId: string | null;
}

/** What is at stake, then what happened. */
const Readout = ({ question, choiceId }: ReadoutProps) => {
	const isAnswered = !!choiceId;
	const isRight = isAnswered && choiceId === question?.answerId;
	const pointsLeft = usePointsLeft(question?.startedAt, isAnswered);
	const points = isAnswered && !isRight ? 0 : pointsLeft;

	const answerIndex =
		question?.choices.findIndex((c) => c.id === question.answerId) ?? -1;
	const name = question?.choices[answerIndex]?.name;
	const answer = name ? sayName(name) : "";

	const [title, text] = !question
		? ["Finding a song", "Skipping those that cannot be played."]
		: !isAnswered
			? ["Which one is playing?", "Every second costs a point."]
			: isRight
				? ["That's the one", `${points} points for ${answer}.`]
				: ["Not this time", `It was ${answer}.`];

	return (
		<ReadoutView
			points={points}
			ink={isRight ? PIGMENTS[answerIndex] : undefined}
			title={title}
			text={text}
		/>
	);
};

export default Readout;
