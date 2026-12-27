"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import ListItem from "@/components/custom/list-item";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { playlistPath, SOURCE_LABELS } from "@/lib/music-source";
import {
	deleteFromHistory,
	getHistory,
	type HistoryEntry,
} from "@/lib/playlist-history";

const PlaylistHistory = () => {
	const [playlists, setPlaylists] = useState<HistoryEntry[]>([]);

	// localStorage does not exist while rendering on the server
	useEffect(() => setPlaylists(getHistory()), []);

	if (!playlists.length) {
		return null;
	}

	return (
		<Card className="dark:bg-slate-900 bg-white">
			<CardHeader>
				<h2 className="text-2xl font-bold pb-2">History</h2>
			</CardHeader>

			<CardContent>
				<ul className="flex flex-col gap-4">
					{playlists.toReversed().map((playlist) => (
						<ListItem key={playlistPath(playlist)}>
							<Link
								href={playlistPath(playlist)}
								className="w-10/12 break-words"
							>
								{playlist.name}{" "}
								<small className="text-muted-foreground">
									{SOURCE_LABELS[playlist.source]}
								</small>
							</Link>
							<Button
								variant="ghost"
								size="icon"
								aria-label={`Remove ${playlist.name} from history`}
								onClick={() => setPlaylists(deleteFromHistory(playlist))}
							>
								<X />
							</Button>
						</ListItem>
					))}
				</ul>
			</CardContent>
		</Card>
	);
};

export default PlaylistHistory;
