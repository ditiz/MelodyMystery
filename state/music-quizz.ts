import { atom } from "jotai";
import type { QuizzError } from "@/types/Error";

// Only what has to survive a page change. The game itself lives in useQuizz.
export const errorsAtom = atom<QuizzError[]>([]);
export const scoreAtom = atom<number>(0);
export const nbRoundAtom = atom<number>(10);
