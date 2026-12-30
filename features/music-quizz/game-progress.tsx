import { useAtomValue } from "jotai";
import RoundBars from "@/components/round-bars";
import { roundsAtom, scoreAtom } from "@/state/music-quizz";

/** More bars than this do not fit next to the rest. */
const MAX_BARS = 20;

interface GameProgressProps {
	round: number;
	nbRound: number;
}

const GameProgress = ({ round, nbRound }: GameProgressProps) => {
	const rounds = useAtomValue(roundsAtom);
	const score = useAtomValue(scoreAtom);

	return (
		<div className="flex items-center gap-4 whitespace-nowrap font-semibold lg:gap-6">
			{nbRound <= MAX_BARS ? (
				<RoundBars
					rounds={rounds}
					nbRound={nbRound}
					className="h-8 gap-0.5 max-sm:hidden *:w-2"
				/>
			) : null}
			<span>
				<span className="max-sm:sr-only">Round </span>
				{round}
				<span className="text-muted-foreground"> / {nbRound}</span>
			</span>
			<span>
				{score}
				<span className="text-muted-foreground"> pts</span>
			</span>
		</div>
	);
};

export default GameProgress;
