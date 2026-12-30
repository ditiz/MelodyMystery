"use client";

import { Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import DeezerCredit from "@/features/music-quizz/deezer-credit";
import GameIntro from "@/features/music-quizz/game-intro";
import VolumeControl from "@/features/music-quizz/volume-control";
import { useBattle } from "@/hooks/useBattle";
import { DEFAULT_VOLUME } from "@/hooks/useSongPlayer";
import type { BattleKind } from "@/lib/battle";
import type { PlaylistRef } from "@/lib/music-source";
import BattleProgress from "./battle-progress";
import BattleReadout from "./battle-readout";
import BattleResult from "./battle-result";
import BattleSettingsInputs from "./battle-settings";
import Duel from "./duel";

const RULES: Record<BattleKind, string> = {
	artists: "Two artists, one choice, until your favorite is left.",
	songs: "Two songs, one choice, until your favorite is left.",
};

interface BattleProps {
	kind: BattleKind;
	playlist: PlaylistRef;
}

const BattleGame = ({
	kind,
	playlist,
	onRestart,
}: BattleProps & { onRestart: () => void }) => {
	const battle = useBattle(playlist, kind);
	const { phase, size, winners, sides, choose, listen } = battle;
	const { format } = battle.settings;

	// 1 and 2 choose, the arrows listen
	useEffect(() => {
		if (phase !== "dueling" || !sides) return;

		const handleKey = (event: KeyboardEvent) => {
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			// The arrows also move the volume, and a key can be held down
			if (event.defaultPrevented || event.repeat) return;

			const chosen = sides[Number(event.key) - 1];
			if (chosen) choose(chosen);
			if (event.key === "ArrowLeft") listen(sides[0]);
			if (event.key === "ArrowRight") listen(sides[1]);
		};
		window.addEventListener("keydown", handleKey);
		return () => window.removeEventListener("keydown", handleKey);
	});

	const undoButton = winners.length ? (
		<Button
			variant="secondary"
			size={phase === "over" ? "lg" : "default"}
			onClick={battle.undo}
		>
			<Undo2 />
			{phase === "over" ? "Undo last choice" : "Undo"}
		</Button>
	) : null;

	return (
		<article className="gutter flex flex-1 flex-col">
			<div className="flex min-h-12 items-center justify-between gap-3 sm:gap-4 lg:gap-8">
				<BattleProgress nbPlayed={winners.length} size={size} />
				{playlist.source === "deezer" ? <DeezerCredit /> : null}
				<VolumeControl
					defaultVolume={DEFAULT_VOLUME}
					onChange={battle.setVolume}
				/>
			</div>

			{phase === "loading" || phase === "ready" ? (
				<GameIntro
					playlist={playlist}
					battle={kind}
					rules={
						// Fewer than asked when the playlist is short
						size
							? `${RULES[kind]} ${size} ${kind}, ${size - 1} duels.`
							: RULES[kind]
					}
					settings={
						<BattleSettingsInputs
							settings={battle.settings}
							onChange={battle.changeSettings}
						/>
					}
					controls="Choose with keys 1 and 2, listen with the arrows."
					isLoading={phase === "loading"}
					isResuming={false}
					onStart={battle.start}
				/>
			) : phase === "over" ? (
				<BattleResult
					kind={kind}
					format={format}
					ranking={battle.ranking}
					playlist={playlist}
					undoButton={undoButton}
					onRestart={onRestart}
				/>
			) : (
				<div className="flex flex-1 flex-col gap-4 pb-4 lg:gap-6 lg:pb-0">
					<div className="flex min-h-24 items-end justify-between gap-4 md:min-h-28 lg:min-h-36 short:min-h-24">
						<BattleReadout
							kind={kind}
							format={format}
							size={size}
							nbPlayed={winners.length}
							sides={sides}
							isChoosing={battle.isChoosing}
						/>
						{undoButton}
					</div>
					<Duel
						sides={sides}
						chosenSeat={battle.isChoosing ? null : winners.at(-1)}
						sound={battle.sound}
						onListen={listen}
						onChoose={choose}
					/>
				</div>
			)}

			{/* Players only make sound */}
			<div ref={battle.containerRef} className="offstage" inert />
		</article>
	);
};

/** Another battle on the same playlist is a new draw. */
const Battle = (props: BattleProps) => {
	const [attempt, setAttempt] = useState(0);

	return (
		<BattleGame
			key={attempt}
			{...props}
			onRestart={() => setAttempt(attempt + 1)}
		/>
	);
};

export default Battle;
