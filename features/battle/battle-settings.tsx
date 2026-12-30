"use client";

import OptionToggle from "@/components/custom/option-toggle";
import { BATTLE_SIZES, type BattleFormat, type BattleSize } from "@/lib/battle";
import type { BattleSettings } from "@/state/game-mode";

const FORMATS: [BattleFormat, string][] = [
	["bracket", "Bracket"],
	["winner-stays", "Winner stays"],
];
const SIZES = BATTLE_SIZES.map((size) => [String(size), String(size)] as const);

interface BattleSettingsInputsProps {
	settings: BattleSettings;
	onChange: (settings: BattleSettings) => void;
}

const BattleSettingsInputs = ({
	settings,
	onChange,
}: BattleSettingsInputsProps) => {
	const change = (changed: Partial<BattleSettings>) =>
		onChange({ ...settings, ...changed });

	return (
		<>
			<div>
				<p className="mb-2 font-semibold text-sm">How many</p>
				<OptionToggle
					label="How many compete"
					options={SIZES}
					value={String(settings.size)}
					onChange={(size) => change({ size: Number(size) as BattleSize })}
				/>
			</div>
			<div>
				<p className="mb-2 font-semibold text-sm">Format</p>
				<OptionToggle
					label="Format"
					options={FORMATS}
					value={settings.format}
					onChange={(format) => change({ format })}
				/>
			</div>
		</>
	);
};

export default BattleSettingsInputs;
