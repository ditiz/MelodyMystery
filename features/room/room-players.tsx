import { PIGMENTS } from "@/lib/pigments";
import type { RoomPlayer } from "@/lib/room";

interface RoomPlayersProps {
	/** The host first. */
	players: RoomPlayer[];
	selfId: string;
}

/** Who is there: one lying pillar each, all from the same line. */
const RoomPlayers = ({ players, selfId }: RoomPlayersProps) => (
	<section>
		<h2 className="mb-2 font-semibold text-sm" aria-live="polite">
			{players.length === 1 ? "1 player" : `${players.length} players`}
		</h2>
		<ul className="flex flex-col items-start gap-1.5 overflow-x-clip border-foreground border-l-4">
			{players.map(({ id, name }, i) => {
				const tags = [i === 0 && "host", id === selfId && "you"].filter(
					Boolean,
				);
				return (
					<li
						key={id}
						className="pillar flex h-11 max-w-full items-center gap-3 rounded-r-3xl bg-(--pillar) pr-6 pl-4 text-ink"
						style={
							{
								"--pillar": PIGMENTS[i % PIGMENTS.length],
								"--from": "-100% 0",
							} as React.CSSProperties
						}
					>
						<span className="headline min-w-0 truncate text-nowrap! text-2xl leading-tight">
							{name}
						</span>
						{tags.length ? (
							<span className="shrink-0 text-sm">{tags.join(", ")}</span>
						) : null}
					</li>
				);
			})}
		</ul>
	</section>
);

export default RoomPlayers;
