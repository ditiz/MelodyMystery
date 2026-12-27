import { useAtomValue } from "jotai";
import { scoreAtom } from "@/state/music-quizz";

interface DisplayScoreProps {
	round: number;
	nbRound: number;
}

const DisplayScore = ({ round, nbRound }: DisplayScoreProps) => {
	const score = useAtomValue(scoreAtom);

	return (
		<article className="flex gap-6 text-muted-foreground font-semibold lg:text-lg">
			<section className="flex gap-2">
				<span>Score:</span>
				<span>{score}</span>
			</section>
			<section className="flex gap-2">
				<span>Round:</span>
				<span>
					{round} / {nbRound}
				</span>
			</section>
		</article>
	);
};

export default DisplayScore;
