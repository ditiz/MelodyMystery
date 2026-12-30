"use client";

import { useAtomValue } from "jotai";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import PlaylistCard from "@/components/playlist-card";
import { presetsFor } from "@/lib/playlist-presets";
import { battleKindAtom } from "@/state/game-mode";
import { musicSourceAtom } from "@/state/music-source";

const NB_SHOWN = 8;

const PlaylistPresets = () => {
	const source = useAtomValue(musicSourceAtom);
	const presets = presetsFor(source, useAtomValue(battleKindAtom));

	return (
		<section>
			<div className="mb-6 flex items-baseline justify-between gap-4">
				<h2 className="headline text-3xl lg:text-4xl">Or pick one of these</h2>
				<Link
					href="/playlist-presets"
					className="group flex shrink-0 items-center gap-2 rounded-sm font-semibold"
				>
					All {presets.length}
					<ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
				</Link>
			</div>

			<ul className="grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-9">
				{presets.slice(0, NB_SHOWN).map(({ id, name }) => (
					<li key={id}>
						<PlaylistCard playlist={{ source, id, name }} />
					</li>
				))}
			</ul>
		</section>
	);
};

export default PlaylistPresets;
