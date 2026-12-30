import { Check, X } from "lucide-react";
import { PIGMENTS } from "@/lib/pigments";
import { type Choice, NB_CHOICES } from "@/lib/quizz";
import { cn } from "@/lib/utils";

/** Each pillar has its own height and rhythm. */
const RHYTHMS = [
	{ tempo: "1.3s", offset: "-0.2s", rest: 30 },
	{ tempo: "1.05s", offset: "-0.7s", rest: 10 },
	{ tempo: "1.45s", offset: "-1.1s", rest: 22 },
	{ tempo: "1.15s", offset: "-0.4s", rest: 38 },
];

/** Longer names than this are set smaller. */
const LONG_NAME = 30;

type PillarState = "empty" | "open" | "chosen" | "right" | "picked" | "other";

/** How far a pillar is from the top, as a part of the room above its text. */
const levelOf = (state: PillarState, rest: number) => {
	switch (state) {
		case "empty":
			return 62;
		case "open":
		case "chosen":
			return rest;
		case "right":
			return 0;
		default:
			return 82;
	}
};

interface PillarProps {
	index: number;
	choice?: Choice;
	state: PillarState;
	disabled: boolean;
	onChoose: (id: string) => void;
}

const Pillar = ({ index, choice, state, disabled, onChoose }: PillarProps) => {
	const { tempo, offset, rest } = RHYTHMS[index];
	const name = choice?.name;
	const isLost = state === "picked" || state === "other";

	return (
		<button
			type="button"
			disabled={disabled || state !== "open"}
			onClick={() => choice && onChoose(choice.id)}
			// The song goes on after the answer
			data-beating={!isLost}
			className={cn(
				"pillar group flex min-w-0 flex-1 text-left lg:row-span-2 lg:grid lg:grid-rows-subgrid",
				isLost ? "text-muted-foreground" : "text-ink",
			)}
			style={
				{
					"--pillar": isLost ? "var(--muted)" : PIGMENTS[index],
					"--i": index,
					"--tempo": tempo,
					"--offset": offset,
				} as React.CSSProperties
			}
		>
			<span
				className="pillar-cap order-last w-[22%] shrink-0 max-lg:-ml-px lg:order-first lg:-mb-px lg:min-h-24 lg:w-full"
				style={{ "--level": `${levelOf(state, rest)}%` } as React.CSSProperties}
			/>
			<span className="flex min-w-0 flex-1 items-center gap-4 bg-(--pillar) py-3 pl-4 md:max-lg:gap-6 md:max-lg:pl-7 lg:min-h-72 lg:flex-col lg:items-start lg:gap-4 lg:px-6 lg:pt-1 lg:pb-8 short:min-h-52 short:gap-3 short:pb-5">
				<span className="flex shrink-0 items-center gap-3 font-semibold">
					<span
						aria-hidden="true"
						className={cn(
							"grid size-9 place-items-center rounded-full md:size-11 md:text-lg",
							state === "right" || state === "picked"
								? "bg-foreground text-background"
								: "bg-ink/12",
							(state === "right" || state === "chosen") && "bg-ink text-paper",
						)}
					>
						{state === "right" ? (
							<Check className="size-5 lg:size-6" strokeWidth={3} />
						) : state === "picked" ? (
							<X className="size-5 lg:size-6" strokeWidth={3} />
						) : (
							index + 1
						)}
					</span>
					{state === "right" || state === "picked" || state === "chosen" ? (
						<span className="max-lg:sr-only">
							{state === "right" ? "Right answer" : "Your answer"}
						</span>
					) : null}
				</span>
				{name ? (
					<span className="min-w-0 hyphens-auto break-words lg:w-full">
						<span className="line-clamp-1 text-sm leading-snug md:text-lg lg:mb-1.5 lg:line-clamp-2">
							{name.artist}
						</span>
						<span
							className={cn(
								"headline line-clamp-2 text-xl leading-[1.15] lg:line-clamp-5",
								name.song.length > LONG_NAME
									? "text-lg md:text-2xl"
									: "md:text-4xl short:text-3xl",
							)}
						>
							{name.song}
						</span>
						<span className="line-clamp-1 text-xs opacity-75 lg:mt-1 lg:line-clamp-2 lg:text-sm">
							{[name.original, name.note].filter(Boolean).join(" ")}
						</span>
					</span>
				) : null}
			</span>
		</button>
	);
};

interface AnswersProps {
	/** None while the next song is on its way. */
	choices?: Choice[];
	/** Once it can be seen: with friends, some time after the choice. */
	answerId: string | null;
	choiceId: string | null;
	/** To watch the others play. */
	disabled?: boolean;
	onChoose: (id: string) => void;
}

const Answers = ({
	choices,
	answerId,
	choiceId,
	disabled = false,
	onChoose,
}: AnswersProps) => {
	const stateOf = (id?: string): PillarState => {
		if (!id) return "empty";
		if (id === answerId) return "right";
		if (answerId) return id === choiceId ? "picked" : "other";
		if (choiceId) return id === choiceId ? "chosen" : "other";
		return "open";
	};

	return (
		<section
			aria-label="Answers"
			className="flex flex-1 flex-col gap-2.5 overflow-y-clip max-lg:min-h-72 lg:col-span-2 lg:min-h-96 short:min-h-80 lg:grid lg:grid-cols-4 lg:grid-rows-[1fr_auto] lg:gap-x-4 lg:gap-y-0"
		>
			{Array.from({ length: NB_CHOICES }, (_, index) => {
				const choice = choices?.[index];
				return (
					<Pillar
						key={PIGMENTS[index]}
						index={index}
						choice={choice}
						state={stateOf(choice?.id)}
						disabled={disabled}
						onChoose={onChoose}
					/>
				);
			})}
		</section>
	);
};

export default Answers;
