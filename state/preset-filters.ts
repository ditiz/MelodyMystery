import { atom } from "jotai";
import { NO_FILTERS } from "@/lib/preset-filters";

/** Still there when coming back from a game. */
export const presetFiltersAtom = atom(NO_FILTERS);
