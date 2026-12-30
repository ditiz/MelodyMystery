import { PIGMENTS } from "@/lib/pigments";
import { MAX_POINTS, type RoundResult } from "@/lib/quizz";
import { cn } from "@/lib/utils";

interface RoundBarsProps {
	rounds: RoundResult[];
	/** Rounds still to play are shown too. */
	nbRound?: number;
	className?: string;
	style?: React.CSSProperties;
}

/** A game as an equalizer: one bar per round, as high as its points. */
const RoundBars = ({
	rounds,
	nbRound = rounds.length,
	className,
	style,
}: RoundBarsProps) => (
	<div
		aria-hidden="true"
		className={cn("flex items-end", className)}
		style={style}
	>
		{Array.from({ length: nbRound }, (_, i) => {
			const round = rounds[i];
			return (
				<div
					// biome-ignore lint/suspicious/noArrayIndexKey: a round is its position
					key={i}
					className="min-h-[6%] rounded-t-[0.35em] bg-accent transition-[height] duration-500 ease-spring"
					style={{
						height: `${((round?.points ?? 0) / MAX_POINTS) * 100}%`,
						background: round?.correct
							? PIGMENTS[i % PIGMENTS.length]
							: undefined,
					}}
				/>
			);
		})}
	</div>
);

export default RoundBars;
