import { Check } from "lucide-react";
import { PIGMENTS } from "@/lib/pigments";
import { type RoomGame, rankPlayers } from "@/lib/room";
import { cn } from "@/lib/utils";

interface ScoreboardProps {
	game: RoomGame;
	selfId: string;
	className?: string;
}

/** Most names fit in the shortest bar. Longer ones stretch it. */
const SHORTEST = 60;

/** The players as lying pillars, as long as their points. */
const Scoreboard = ({ game, selfId, className }: ScoreboardProps) => {
	const ranks = rankPlayers(game);
	const best = Math.max(1, ranks[0].points);
	const seatOf = (id: string) => game.players.findIndex((p) => p.id === id);

	return (
		<section className={className}>
			<h2 className="mb-2 font-semibold text-sm">Scoreboard</h2>
			{/* The bars of all rows have the same room, whatever the points beside */}
			<ol className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 overflow-x-clip border-foreground border-l-4">
				{ranks.map((player) => {
					const { id, name, rank, points, last } = player;
					const length = SHORTEST + (100 - SHORTEST) * (points / best);
					const tags = [
						id === selfId && "you",
						player.isAway && "away",
						player.isWatching && "watching",
					].filter(Boolean);

					return (
						<li
							key={id}
							className="col-span-full grid grid-cols-subgrid items-center"
						>
							<div className="min-w-0">
								<div
									className={cn(
										"flex h-11 w-fit max-w-full items-center gap-2.5 rounded-r-3xl pr-4 pl-3 transition-[min-width] duration-500 ease-spring",
										player.isAway
											? "bg-muted text-muted-foreground"
											: "text-ink",
									)}
									style={{
										minWidth: `${length}%`,
										background: player.isAway
											? undefined
											: PIGMENTS[seatOf(id) % PIGMENTS.length],
									}}
								>
									<span className="font-semibold text-sm tabular-nums">
										{rank}
									</span>
									<span className="headline min-w-0 truncate text-nowrap! text-xl leading-tight">
										{name}
									</span>
									{tags.length ? (
										<span className="shrink-0 text-sm">{tags.join(", ")}</span>
									) : null}
									{player.hasAnswered && game.phase === "guessing" ? (
										<span className="ml-auto shrink-0">
											<Check className="size-5" strokeWidth={3} aria-hidden />
											<span className="sr-only">has answered</span>
										</span>
									) : null}
								</div>
							</div>
							<span className="whitespace-nowrap text-right tabular-nums">
								{last && game.phase === "answered" ? (
									<span className="mr-2 text-muted-foreground text-sm">
										+{last.points}
									</span>
								) : null}
								<span className="font-semibold text-lg">{points}</span>
								<span className="sr-only"> points</span>
							</span>
						</li>
					);
				})}
			</ol>
		</section>
	);
};

export default Scoreboard;
