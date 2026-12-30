"use client";

import { useAtomValue } from "jotai";
import type { BattleKind } from "@/lib/battle";
import { battleKindAtom } from "@/state/game-mode";

const BATTLES: Record<BattleKind, string> = {
	artists: "Two artists, one choice. Keep going until your favorite is left.",
	songs: "Two songs, one choice. Keep going until your favorite is left.",
};

/** The selected mode, in a sentence. */
const Pitch = () => {
	const battle = useAtomValue(battleKindAtom);

	return (
		<p className="max-w-[26ch] text-pretty text-2xl leading-tight lg:text-[2.5rem]">
			{battle
				? BATTLES[battle]
				: "A song plays. Find its title among four, as fast as you can."}
		</p>
	);
};

export default Pitch;
