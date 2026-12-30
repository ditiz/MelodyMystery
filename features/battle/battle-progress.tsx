interface BattleProgressProps {
	nbPlayed: number;
	/** Zero while loading. */
	size: number;
}

const BattleProgress = ({ nbPlayed, size }: BattleProgressProps) => {
	const nbDuels = size - 1;
	if (nbDuels < 1) return <span className="font-semibold">Battle</span>;

	return (
		<div className="flex items-center gap-4 whitespace-nowrap font-semibold tabular-nums">
			<span
				aria-hidden="true"
				className="h-2 w-28 overflow-hidden rounded-full bg-accent max-sm:hidden lg:w-40"
			>
				<span
					className="block h-full rounded-full bg-foreground transition-[width] duration-500 ease-rise"
					style={{ width: `${(nbPlayed / nbDuels) * 100}%` }}
				/>
			</span>
			<span>
				<span className="max-sm:sr-only">Duel </span>
				{Math.min(nbPlayed + 1, nbDuels)}
				<span className="text-muted-foreground"> / {nbDuels}</span>
			</span>
		</div>
	);
};

export default BattleProgress;
