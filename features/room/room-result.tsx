import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import DeezerCredit from "@/features/music-quizz/deezer-credit";
import RoundList from "@/features/music-quizz/round-list";
import type { RoundResult } from "@/lib/quizz";
import { type RoomGame, rankPlayers } from "@/lib/room";
import type { Referee } from "@/lib/room-referee";
import Scoreboard from "./scoreboard";

const listNames = new Intl.ListFormat("en", { type: "conjunction" });

interface RoomResultProps {
	game: RoomGame;
	selfId: string;
	/** Only for the host. */
	referee: Referee | null;
	/** Those this device has seen. */
	rounds: RoundResult[];
	notes: React.ReactNode;
	onPickPlaylist: () => void;
}

/** Who won, until the host starts the next game. */
const RoomResult = ({
	game,
	selfId,
	referee,
	rounds,
	notes,
	onPickPlaylist,
}: RoomResultProps) => {
	const titleRef = useRef<HTMLHeadingElement>(null);
	useEffect(() => titleRef.current?.focus({ preventScroll: true }), []);

	const winners = rankPlayers(game).filter(({ rank }) => rank === 1);
	const [{ points, nbFound }] = winners;
	const names = listNames.format(winners.map(({ name }) => name));
	const title = !points
		? "Nobody wins"
		: `${names} ${winners.length > 1 ? "win" : "wins"}`;
	const hostName = game.players[0].name;

	return (
		<article className="gutter flex flex-col gap-10 pb-20 lg:gap-14">
			<div className="flex min-h-12 items-center justify-end">
				{game.playlist.source === "deezer" ? <DeezerCredit /> : null}
			</div>
			<section>
				{notes}
				<h1
					ref={titleRef}
					tabIndex={-1}
					className="headline break-words text-5xl outline-none lg:text-8xl"
				>
					{title}
				</h1>
				<p className="mt-3 text-lg text-muted-foreground lg:mt-5 lg:text-xl">
					{points
						? winners.length > 1
							? `${points} points each, on ${game.playlist.name}.`
							: `${points} points, ${nbFound} of ${game.nbRound} found on ${game.playlist.name}.`
						: `Tough playlist: ${game.playlist.name}.`}
				</p>
				<Scoreboard
					game={game}
					selfId={selfId}
					className="mt-8 max-w-3xl lg:mt-10"
				/>
				{referee ? (
					<div className="mt-8 flex flex-wrap gap-3">
						<Button
							size="lg"
							variant="highlight"
							onClick={() => referee.start(game.nbRound)}
						>
							Play again
						</Button>
						<Button size="lg" variant="secondary" onClick={onPickPlaylist}>
							Change playlist
						</Button>
						<Button size="lg" variant="secondary" onClick={referee.stop}>
							Back to the room
						</Button>
					</div>
				) : (
					<div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
						<p className="text-lg">
							Stay here: {hostName} can start another game.
						</p>
						<Button asChild size="lg" variant="secondary">
							<Link href="/">Leave</Link>
						</Button>
					</div>
				)}
			</section>
			{rounds.length ? <RoundList rounds={rounds} /> : null}
		</article>
	);
};

export default RoomResult;
