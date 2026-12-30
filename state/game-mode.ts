import { atom } from "jotai";
import type { BattleFormat, BattleKind, BattleSize } from "@/lib/battle";

export type GameMode = "blind-test" | BattleKind;

export interface BattleSettings {
	format: BattleFormat;
	size: BattleSize;
}

/** What the playlists of the home page open. */
export const gameModeAtom = atom<GameMode>("blind-test");

export const battleSettingsAtom = atom<BattleSettings>({
	format: "bracket",
	size: 16,
});

/** The kind of battle to open, undefined for a blind test. */
export const battleKindAtom = atom((get) => {
	const mode = get(gameModeAtom);
	return mode === "blind-test" ? undefined : mode;
});
