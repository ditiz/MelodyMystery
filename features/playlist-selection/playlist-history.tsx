"use client";

import { useAtomValue } from "jotai";
import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import Cover from "@/components/cover";
import { Button } from "@/components/ui/button";
import { gamePath, SOURCE_LABELS } from "@/lib/music-source";
import {
	deleteFromHistory,
	getHistory,
	type HistoryEntry,
} from "@/lib/playlist-history";
import { battleKindAtom } from "@/state/game-mode";

const PlaylistHistory = () => {
	const battle = useAtomValue(battleKindAtom);
	const [playlists, setPlaylists] = useState<HistoryEntry[]>([]);

	// localStorage does not exist while rendering on the server
	useEffect(() => setPlaylists(getHistory()), []);

	if (!playlists.length) return null;

	return (
		<section>
			<h2 className="headline mb-6 text-3xl lg:text-4xl">Played before</h2>
			<ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
				{playlists.toReversed().map((playlist) => (
					<li
						key={gamePath(playlist)}
						className="flex items-center gap-2 bg-card pr-2 transition-colors focus-within:bg-secondary hover:bg-secondary"
					>
						<Link
							href={gamePath(playlist, battle)}
							className="flex min-w-0 flex-1 items-center gap-4"
						>
							<Cover playlist={playlist} className="w-20 shrink-0" />
							<span className="min-w-0">
								<span className="block truncate font-semibold">
									{playlist.name}
								</span>
								<span className="text-muted-foreground text-sm">
									{SOURCE_LABELS[playlist.source]}
								</span>
							</span>
						</Link>
						<Button
							variant="ghost"
							size="icon"
							className="text-muted-foreground hover:bg-accent hover:text-foreground"
							aria-label={`Remove ${playlist.name} from history`}
							onClick={() => setPlaylists(deleteFromHistory(playlist))}
						>
							<X />
						</Button>
					</li>
				))}
			</ul>
		</section>
	);
};

export default PlaylistHistory;
