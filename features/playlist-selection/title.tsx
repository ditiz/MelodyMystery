"use client";

import { useEffect, useState } from "react";
import Lettering from "@/components/lettering";
import { PIGMENTS } from "@/lib/pigments";

const ONE_LINE = { width: 1400, height: 330, gap: 7 };
const TWO_LINES = { width: 360, height: 300, gap: 4 };
const OPENING = 2600;

/** The name of the game, on one line or two depending on the room. */
const Title = () => {
	// Plays a few bars, then lets people read
	const [isPlaying, setIsPlaying] = useState(true);
	useEffect(() => {
		const timer = setTimeout(() => setIsPlaying(false), OPENING);
		return () => clearTimeout(timer);
	}, []);

	return (
		<h1>
			<span className="sr-only">Melody Mystery</span>
			<Lettering
				lines={["MELODY MYSTERY"]}
				box={ONE_LINE}
				wave="title"
				inks={PIGMENTS}
				colorBy="letter"
				playing={isPlaying}
				followsPointer
				className="lettering-rise overflow-hidden max-md:hidden"
			/>
			<Lettering
				lines={["MELODY", "MYSTERY"]}
				box={TWO_LINES}
				wave="roll"
				inks={PIGMENTS}
				colorBy="letter"
				playing={isPlaying}
				className="lettering-rise overflow-hidden md:hidden"
			/>
		</h1>
	);
};

export default Title;
