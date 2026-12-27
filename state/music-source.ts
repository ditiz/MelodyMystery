import { atomWithStorage } from "jotai/utils";
import type { MusicSource } from "@/lib/music-source";

/** Remembered in the browser. */
export const musicSourceAtom = atomWithStorage<MusicSource>(
	"music_source",
	"youtube",
);
