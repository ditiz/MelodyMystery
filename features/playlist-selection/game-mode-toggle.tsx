"use client";

import { useAtom } from "jotai";
import OptionToggle from "@/components/custom/option-toggle";
import { type GameMode, gameModeAtom } from "@/state/game-mode";

const MODES: [GameMode, string][] = [
	["blind-test", "Blind test"],
	["artists", "Artist battle"],
	["songs", "Song battle"],
];

const GameModeToggle = () => {
	const [mode, setMode] = useAtom(gameModeAtom);

	return (
		<OptionToggle
			label="Game mode"
			size="lg"
			options={MODES}
			value={mode}
			onChange={setMode}
		/>
	);
};

export default GameModeToggle;
