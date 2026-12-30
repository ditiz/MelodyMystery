"use client";

import { useAtomValue } from "jotai";
import { History, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import Cover from "@/components/cover";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { gamePath, SOURCE_LABELS } from "@/lib/music-source";
import {
	addToHistory,
	deleteFromHistory,
	getHistory,
} from "@/lib/playlist-history";
import { battleKindAtom } from "@/state/game-mode";

/** Only drawn once opened, so in a browser: localStorage is there. */
const HistoryList = ({ onLeave }: { onLeave: () => void }) => {
	const battle = useAtomValue(battleKindAtom);
	const [playlists, setPlaylists] = useState(getHistory);

	if (!playlists.length) {
		return (
			<p className="text-muted-foreground">
				The playlists you play will be here.
			</p>
		);
	}

	return (
		<ul className="flex flex-col gap-2">
			{playlists.toReversed().map((playlist) => (
				<li
					key={gamePath(playlist)}
					className="flex items-center gap-1 transition-colors focus-within:bg-secondary hover:bg-secondary"
				>
					<Link
						href={gamePath(playlist, battle)}
						onClick={() => {
							addToHistory(playlist);
							onLeave();
						}}
						className="flex min-w-0 flex-1 items-center gap-3"
					>
						<Cover playlist={playlist} className="w-14 shrink-0" />
						<span className="min-w-0 leading-snug">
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
	);
};

/** The playlists played in this browser, the last one first. */
const PlaylistHistory = () => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<Popover open={isOpen} onOpenChange={setIsOpen}>
			<PopoverTrigger asChild>
				<Button variant="ghost" size="icon" aria-label="Played before">
					<History />
				</Button>
			</PopoverTrigger>
			<PopoverContent
				align="end"
				collisionPadding={16}
				className="max-h-[min(var(--radix-popover-content-available-height),32rem)] w-[min(22rem,100vw-2rem)] overflow-y-auto"
			>
				<h2 className="headline mb-4 text-2xl">Played before</h2>
				<HistoryList onLeave={() => setIsOpen(false)} />
			</PopoverContent>
		</Popover>
	);
};

export default PlaylistHistory;
