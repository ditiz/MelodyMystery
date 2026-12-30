import Link from "next/link";
import Lettering from "@/components/lettering";
import { Button } from "@/components/ui/button";
import CopyLinkButton from "@/features/music-quizz/copy-link-button";
import type { Side } from "@/hooks/useBattle";
import type { BattleFormat, BattleKind } from "@/lib/battle";
import { isFullyDrawn, splitName } from "@/lib/lettering";
import type { PlaylistRef } from "@/lib/music-source";
import { PIGMENTS } from "@/lib/pigments";

const NOUNS: Record<BattleKind, string> = { artists: "artist", songs: "song" };

/** Units of the drawing, not pixels. */
const LETTER_WIDTH = 100;
const LINE_HEIGHT = 190;

const countDuels = (wins: number) => (wins === 1 ? "1 duel" : `${wins} duels`);

/** The name as an equalizer when it can be, or in plain letters. */
const WinnerName = ({ name }: { name: string }) => {
	if (!isFullyDrawn(name)) {
		return (
			<h1 className="headline break-words pb-4 text-5xl sm:text-7xl lg:pb-6 lg:text-9xl">
				{name}
			</h1>
		);
	}

	const lines = splitName(name);
	const width = Math.max(...lines.map((line) => line.length)) * LETTER_WIDTH;
	const height = lines.length * LINE_HEIGHT;

	return (
		<h1>
			<span className="sr-only">{name}</span>
			<span
				className="block"
				// As wide as possible, without pushing the rest off the screen
				style={{ maxWidth: `${((width / height) * 45).toFixed(1)}dvh` }}
			>
				<Lettering
					lines={lines}
					box={{ width, height, gap: 6 }}
					wave="roll"
					inks={PIGMENTS}
					colorBy="letter"
					playing
					followsPointer
					className="lettering-rise overflow-hidden"
				/>
			</span>
		</h1>
	);
};

interface BattleResultProps {
	kind: BattleKind;
	format: BattleFormat;
	ranking: Side[];
	playlist: PlaylistRef;
	undoButton: React.ReactNode;
	onRestart: () => void;
}

const BattleResult = ({
	kind,
	format,
	ranking: [winner, ...others],
	playlist,
	undoButton,
	onRestart,
}: BattleResultProps) => (
	<div className="flex flex-col gap-14 pt-6 pb-20 lg:gap-20 lg:pt-10">
		<section>
			<p className="mb-5 font-semibold text-lg lg:mb-8 lg:text-2xl">
				Your favorite {NOUNS[kind]}
			</p>
			<div className="border-foreground border-b-4">
				<WinnerName name={winner.title} />
			</div>
			<div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-7 lg:mt-8">
				<p className="text-lg text-muted-foreground lg:text-xl">
					{kind === "songs" && winner.subtitle ? `By ${winner.subtitle}. ` : ""}
					{countDuels(winner.wins)} won
					{kind === "artists" && winner.songId && winner.subtitle
						? `, now playing ${winner.subtitle}`
						: ""}
					.
				</p>
				<div className="flex flex-wrap gap-3">
					<Button size="lg" variant="highlight" onClick={onRestart}>
						Battle again
					</Button>
					{undoButton}
					<Button asChild size="lg" variant="secondary">
						<Link href="/">Change playlist</Link>
					</Button>
					<CopyLinkButton playlist={playlist} battle={kind} />
				</div>
			</div>
		</section>

		{others.length ? (
			<section>
				<h2 className="headline mb-5 text-3xl lg:text-4xl">Close behind</h2>
				<ol className="max-w-3xl">
					{others.map(({ seat, title, subtitle, wins }, i) => (
						<li
							key={seat}
							className="flex items-baseline justify-between gap-4 border-b py-3 lg:py-4"
						>
							<span className="min-w-0">
								<span className="font-semibold lg:text-xl">{title}</span>{" "}
								{kind === "songs" ? (
									<span className="text-muted-foreground">{subtitle}</span>
								) : null}
							</span>
							<span className="shrink-0 text-muted-foreground">
								{format === "winner-stays"
									? `${countDuels(wins)} won`
									: i === 0
										? "Finalist"
										: "Semi-finalist"}
							</span>
						</li>
					))}
				</ol>
			</section>
		) : null}
	</div>
);

export default BattleResult;
