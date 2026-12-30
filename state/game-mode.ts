import { atom } from "jotai";
import type { BattleFormat, BattleKind, BattleSize } from "@/lib/battle";

export type GameMode = "blind-test" | "battle";

export interface BattleSettings {
	kind: BattleKind;
	format: BattleFormat;
	size: BattleSize;
}

/** What the playlists of the home page open. */
export const gameModeAtom = atom<GameMode>("blind-test");

export const battleSettingsAtom = atom<BattleSettings>({
	kind: "artists",
	format: "bracket",
	size: 16,
});

/** The kind of battle to open, undefined for a blind test. */
export const battleKindAtom = atom((get) =>
	get(gameModeAtom) === "battle" ? get(battleSettingsAtom).kind : undefined,
);
