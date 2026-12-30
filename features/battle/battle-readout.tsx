import type { Side } from "@/hooks/useBattle";
import { type BattleFormat, type BattleKind, stageAt } from "@/lib/battle";

const NOUNS: Record<BattleKind, string> = { artists: "artist", songs: "song" };

/** Where the battle is, in a few words. */
function titleFor(
	format: BattleFormat,
	size: number,
	nbPlayed: number,
	sides: Side[] | null,
) {
	if (format === "bracket") {
		const { name, duel, nbDuels } = stageAt(size, nbPlayed);
		return nbDuels === 1 ? name : `${name}, ${duel} of ${nbDuels}`;
	}
	const best = sides?.find(({ wins }) => wins > 0);
	if (!best) return "First duel";
	return best.wins === 1
		? `${best.title} stays`
		: `${best.title}, ${best.wins} in a row`;
}

interface BattleReadoutProps {
	kind: BattleKind;
	format: BattleFormat;
	size: number;
	nbPlayed: number;
	sides: Side[] | null;
	isChoosing: boolean;
}

const BattleReadout = ({
	kind,
	format,
	size,
	nbPlayed,
	sides,
	isChoosing,
}: BattleReadoutProps) => (
	<section aria-live="polite" className="min-w-0">
		<h1 className="headline line-clamp-2 break-words text-2xl md:text-4xl lg:text-5xl xl:text-6xl short:text-4xl">
			{titleFor(format, size, nbPlayed, sides)}
		</h1>
		<p className="mt-1 text-pretty text-muted-foreground text-sm md:text-lg lg:mt-3 lg:text-xl short:mt-1.5 short:text-lg">
			{isChoosing
				? `Which ${NOUNS[kind]} do you like more?`
				: "Finding songs that can be played."}
		</p>
	</section>
);

export default BattleReadout;
