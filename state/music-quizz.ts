import { atom } from "jotai";
import type { PlaylistRef } from "@/lib/music-source";
import type { RoundResult } from "@/lib/quizz";
import type { QuizzError } from "@/types/Error";

// Only what has to survive a page change. The game itself lives in useQuizz.
export const errorsAtom = atom<QuizzError[]>([]);
export const nbRoundAtom = atom<number>(10);

/** The current game, or the last one, for the result page. */
export const playlistAtom = atom<PlaylistRef | null>(null);
export const roundsAtom = atom<RoundResult[]>([]);
export const scoreAtom = atom((get) =>
	get(roundsAtom).reduce((total, { points }) => total + points, 0),
);
