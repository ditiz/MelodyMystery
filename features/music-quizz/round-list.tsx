import type { RoundResult } from "@/lib/quizz";
import { cn } from "@/lib/utils";

/** The songs of a game, once it is over. */
const RoundList = ({ rounds }: { rounds: RoundResult[] }) => (
	<section>
		<h2 className="headline mb-5 text-3xl lg:text-4xl">What was playing</h2>
		<ol className="gap-x-16 lg:columns-2">
			{rounds.map(({ name, correct, points }, i) => {
				return (
					<li
						// biome-ignore lint/suspicious/noArrayIndexKey: a round is its position
						key={i}
						className="flex break-inside-avoid items-baseline gap-4 border-b py-3"
					>
						<span className="w-6 shrink-0 text-muted-foreground tabular-nums">
							{i + 1}
						</span>
						<span className="min-w-0 flex-1">
							<span className="font-semibold">{name.song}</span>{" "}
							<span className="text-muted-foreground">
								{name.artist}
								{name.original ? ` (${name.original})` : null}
							</span>
						</span>
						<span
							className={cn(
								"shrink-0 tabular-nums",
								correct ? "font-semibold" : "text-muted-foreground",
							)}
						>
							{correct ? `+${points}` : "Missed"}
						</span>
					</li>
				);
			})}
		</ol>
	</section>
);

export default RoundList;
