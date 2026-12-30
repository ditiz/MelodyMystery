import { atom } from "jotai";
import type { Style } from "@/lib/playlist-styles";

export interface PresetFilters {
	query: string;
	style: Style | null;
	/** By its first year. */
	decade: number | null;
}

export const NO_FILTERS: PresetFilters = {
	query: "",
	style: null,
	decade: null,
};

/** Still there when coming back from a game. */
export const presetFiltersAtom = atom(NO_FILTERS);
