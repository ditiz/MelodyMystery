"use client";

import { useAtomValue } from "jotai";
import Link from "next/link";
import Lettering from "@/components/lettering";
import RoundBars from "@/components/round-bars";
import { Button } from "@/components/ui/button";
import { playlistPath } from "@/lib/music-source";
import { PIGMENTS } from "@/lib/pigments";
import { MAX_POINTS } from "@/lib/quizz";
import { splitTitle } from "@/lib/song-title";
import { cn } from "@/lib/utils";
import { playlistAtom, roundsAtom, scoreAtom } from "@/state/music-quizz";
import CopyLinkButton from "./copy-link-button";

const verdictFor = (part: number) => {
	if (part >= 0.9) return "Perfect pitch";
	if (part >= 0.7) return "What an ear";
	if (part >= 0.4) return "Good ear";
	if (part > 0) return "Just warming up";
	return "Tough playlist";
};

const GameResult = () => {
	const playlist = useAtomValue(playlistAtom);
	const rounds = useAtomValue(roundsAtom);
	const score = useAtomValue(scoreAtom);

	if (!playlist || !rounds.length) {
		return (
			<section className="gutter flex flex-1 flex-col items-start justify-center gap-6 pb-24">
				<h1 className="headline text-4xl lg:text-7xl">No game to show</h1>
				<p className="max-w-[40ch] text-lg text-muted-foreground">
					Results are gone once the page is reloaded. Play a game and yours will
					be here.
				</p>
				<Button asChild size="lg" variant="highlight">
					<Link href="/">Pick a playlist</Link>
				</Button>
			</section>
		);
	}

	const best = rounds.length * MAX_POINTS;
	const nbFound = rounds.filter((round) => round.correct).length;
	const digits = String(score);

	return (
		<div className="gutter flex flex-col gap-14 pt-6 pb-20 lg:gap-20 lg:pt-10">
			<section>
				<h1 className="sr-only">Your score is {score}</h1>
				<div className="flex items-end gap-6 border-foreground border-b-4 lg:gap-16">
					<Lettering
						lines={[digits]}
						box={{ width: digits.length * 105, height: 220, gap: 6 }}
						wave="roll"
						inks={PIGMENTS}
						colorBy="letter"
						followsPointer
						className="lettering-rise h-36 w-auto overflow-hidden sm:h-56 lg:h-[21rem]"
					/>
					<RoundBars
						rounds={rounds}
						className="h-32 min-w-0 flex-1 sm:h-52 lg:h-80 *:min-w-0 *:flex-1"
						// All the gaps together take a quarter of the width at most
						style={{ gap: `min(0.6rem, ${25 / rounds.length}%)` }}
					/>
				</div>
				<div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-7 lg:mt-8">
					<div>
						<p className="headline text-4xl lg:text-6xl">
							{verdictFor(score / best)}
						</p>
						<p className="mt-2 text-lg text-muted-foreground lg:mt-3 lg:text-xl">
							{nbFound} of {rounds.length} found, {score} points out of {best}.
						</p>
					</div>
					<div className="flex flex-wrap gap-3">
						<Button asChild size="lg" variant="highlight">
							<Link href={playlistPath(playlist)}>Play again</Link>
						</Button>
						<Button asChild size="lg" variant="secondary">
							<Link href="/">Change playlist</Link>
						</Button>
						<CopyLinkButton playlist={playlist} />
					</div>
				</div>
			</section>

			<section>
				<h2 className="headline mb-5 text-3xl lg:text-4xl">What was playing</h2>
				<ol className="gap-x-16 lg:columns-2">
					{rounds.map(({ title, correct, points }, i) => {
						const { artist, song } = splitTitle(title);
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
									<span className="font-semibold">{song}</span>{" "}
									<span className="text-muted-foreground">{artist}</span>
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
		</div>
	);
};

export default GameResult;
