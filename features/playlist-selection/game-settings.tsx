"use client";

import { useAtom } from "jotai";
import OptionToggle from "@/components/custom/option-toggle";
import SourceToggle from "@/components/custom/source-toggle";
import { type GameMode, gameModeAtom } from "@/state/game-mode";
import BattleSettingsInputs from "./battle-settings";
import NbRoundInput from "./nb-round-input";

const MODES: [GameMode, string][] = [
	["blind-test", "Blind test"],
	["battle", "Battle"],
];

const GameSettings = () => {
	const [mode, setMode] = useAtom(gameModeAtom);

	return (
		<div className="flex flex-col gap-6">
			<OptionToggle
				label="Game mode"
				size="lg"
				options={MODES}
				value={mode}
				onChange={setMode}
			/>
			<div className="flex flex-wrap gap-x-6 gap-y-5">
				{mode === "battle" ? <BattleSettingsInputs /> : <NbRoundInput />}
				<div>
					<p className="mb-2 font-semibold text-sm">Music from</p>
					<SourceToggle />
				</div>
			</div>
		</div>
	);
};

export default GameSettings;
