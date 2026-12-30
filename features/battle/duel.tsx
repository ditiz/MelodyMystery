import { Check, Headphones, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import Loader from "@/components/ui/Loader";
import type { Side, Sound } from "@/hooks/useBattle";
import { PIGMENTS } from "@/lib/pigments";
import { cn } from "@/lib/utils";

/** Each pillar has its own rhythm. */
const RHYTHMS = [
	{ tempo: "1.3s", offset: "-0.2s" },
	{ tempo: "1.05s", offset: "-0.7s" },
];

/** Longer names than these are set smaller. */
const LONG_NAME = 14;
const VERY_LONG_NAME = 30;

type PillarState = "empty" | "open" | "chosen" | "out";

/** How far a pillar is from the top, as a part of the room above its text. */
const levelOf = (state: PillarState, isHeard: boolean) => {
	if (state === "chosen") return 0;
	if (state === "out") return 82;
	return isHeard ? 8 : 55;
};

interface PillarProps {
	index: number;
	side?: Side;
	state: PillarState;
	sound: Sound | null;
	onListen: (side: Side) => void;
	onChoose: (side: Side) => void;
}

const Pillar = ({
	index,
	side,
	state,
	sound,
	onListen,
	onChoose,
}: PillarProps) => {
	const isWanted = !!side?.songId && sound?.songId === side.songId;
	const isHeard = isWanted && sound.isPlaying;
	const isOut = state === "out";
	const length = side?.title.length ?? 0;

	return (
		<section
			aria-label={side?.title ?? "Contender"}
			// The one that beats is the one that plays
			data-beating={isHeard && !isOut}
			className={cn(
				"pillar flex min-w-0 flex-1 lg:row-span-2 lg:grid lg:grid-rows-subgrid",
				isOut ? "text-muted-foreground" : "text-ink",
			)}
			style={
				{
					"--pillar": isOut ? "var(--muted)" : PIGMENTS[index],
					"--i": index,
					"--tempo": RHYTHMS[index].tempo,
					"--offset": RHYTHMS[index].offset,
				} as React.CSSProperties
			}
		>
			<span
				className="pillar-cap order-last w-[18%] shrink-0 max-lg:-ml-px lg:order-first lg:-mb-px lg:min-h-24 lg:w-full"
				style={
					{ "--level": `${levelOf(state, isHeard)}%` } as React.CSSProperties
				}
			/>
			<div className="flex min-w-0 flex-1 flex-col justify-center gap-4 bg-(--pillar) py-4 pl-5 md:max-lg:gap-6 md:max-lg:pl-8 lg:min-h-80 lg:justify-between lg:gap-8 lg:px-9 lg:pt-1 lg:pb-9 short:min-h-60 short:gap-4 short:pb-6">
				{side ? (
					<>
						<div className="hyphens-auto break-words">
							<h2
								className={cn(
									"headline line-clamp-3 leading-[1.08]",
									length > VERY_LONG_NAME
										? "text-xl md:text-3xl lg:text-4xl"
										: length > LONG_NAME
											? "text-2xl md:text-5xl lg:text-6xl short:text-4xl"
											: "text-4xl md:text-6xl lg:text-7xl xl:text-8xl short:text-6xl",
								)}
							>
								{side.title}
							</h2>
							<p className="mt-1.5 line-clamp-2 leading-snug md:text-xl lg:mt-3 lg:text-2xl short:text-lg">
								{side.subtitle}
							</p>
							{side.detail ? (
								<p className="mt-0.5 line-clamp-1 text-xs opacity-75 lg:mt-1 lg:text-base">
									{side.detail}
								</p>
							) : null}
						</div>
						<div className="flex flex-wrap gap-2.5 lg:gap-3">
							<Button
								size="lg"
								className="bg-ink text-paper hover:bg-paper hover:text-ink max-sm:h-12 max-sm:px-4 max-sm:text-base"
								disabled={state !== "open"}
								aria-label={`Choose ${side.title}`}
								onClick={() => onChoose(side)}
							>
								<Check strokeWidth={3} />
								Choose
							</Button>
							<Button
								size="lg"
								// As wide with every label, or Choose would move
								className="min-w-42 bg-ink/12 px-5 text-current hover:bg-ink/25 max-sm:h-12 max-sm:min-w-35 max-sm:px-4 max-sm:text-base"
								disabled={state !== "open" || !side.songId}
								aria-pressed={isWanted}
								aria-label={
									side.songId
										? `Listen to ${side.title}`
										: `No extract of ${side.title}`
								}
								onClick={() => onListen(side)}
							>
								{!side.songId ? (
									<>
										<VolumeX /> No extract
									</>
								) : isHeard ? (
									<>
										<Volume2 /> Playing
									</>
								) : isWanted ? (
									<>
										<Loader /> Loading
									</>
								) : (
									<>
										<Headphones /> Listen
									</>
								)}
							</Button>
						</div>
					</>
				) : null}
			</div>
		</section>
	);
};

interface DuelProps {
	/** Null before the first duel. */
	sides: Side[] | null;
	/** The one that was just chosen, while the next duel gets ready. */
	chosenSeat?: number | null;
	sound: Sound | null;
	onListen: (side: Side) => void;
	onChoose: (side: Side) => void;
}

/** Two pillars. They rise when their contender comes in. */
const Duel = ({ sides, chosenSeat, sound, onListen, onChoose }: DuelProps) => {
	const stateOf = (side?: Side): PillarState => {
		if (!side) return "empty";
		if (chosenSeat === null || chosenSeat === undefined) return "open";
		return side.seat === chosenSeat ? "chosen" : "out";
	};

	return (
		<div className="flex flex-1 flex-col gap-2.5 overflow-y-clip max-lg:min-h-96 lg:grid lg:min-h-112 lg:grid-cols-2 lg:grid-rows-[1fr_auto] lg:gap-x-5 lg:gap-y-0 short:min-h-88">
			{[0, 1].map((index) => {
				const side = sides?.[index];
				return (
					<Pillar
						key={side ? `seat ${side.seat}` : `empty ${index}`}
						index={index}
						side={side}
						state={stateOf(side)}
						sound={sound}
						onListen={onListen}
						onChoose={onChoose}
					/>
				);
			})}
		</div>
	);
};

export default Duel;
