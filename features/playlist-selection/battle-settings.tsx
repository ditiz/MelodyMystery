"use client";

import { useAtom } from "jotai";
import OptionToggle from "@/components/custom/option-toggle";
import {
	BATTLE_SIZES,
	type BattleFormat,
	type BattleKind,
	type BattleSize,
} from "@/lib/battle";
import { type BattleSettings, battleSettingsAtom } from "@/state/game-mode";

const KINDS: [BattleKind, string][] = [
	["artists", "Artists"],
	["songs", "Songs"],
];
const FORMATS: [BattleFormat, string][] = [
	["bracket", "Bracket"],
	["winner-stays", "Winner stays"],
];
const SIZES = BATTLE_SIZES.map((size) => [String(size), String(size)] as const);

const BattleSettingsInputs = () => {
	const [settings, setSettings] = useAtom(battleSettingsAtom);
	const change = (changed: Partial<BattleSettings>) =>
		setSettings({ ...settings, ...changed });

	return (
		<>
			<div>
				<p className="mb-2 font-semibold text-sm">Between</p>
				<OptionToggle
					label="Who competes"
					options={KINDS}
					value={settings.kind}
					onChange={(kind) => change({ kind })}
				/>
			</div>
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
