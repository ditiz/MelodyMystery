"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { type MusicSource, playlistPath } from "@/lib/music-source";
import { addToHistory } from "@/lib/playlist-history";
import type { PlaylistPreset } from "@/types/Playlist";

const PlaylistPresetItem = ({
	source,
	playlist,
	borderColor,
}: {
	source: MusicSource;
	playlist: PlaylistPreset;
	borderColor: string;
}) => {
	return (
		<Link
			href={playlistPath({ source, id: playlist.id })}
			onClick={() =>
				addToHistory({ source, id: playlist.id, name: playlist.name })
			}
			className={`h-full ${playlist.size ? "row-span-2" : ""}`}
		>
			<article
				className={`h-full bg-linear-to-br ${borderColor} p-1 rounded-lg`}
			>
				<Card className="h-full dark:bg-slate-900 bg-slate-100 rounded-md">
					<CardHeader>
						<h3 className="text-xl font-bold">{playlist.name}</h3>
					</CardHeader>
					<CardContent>
						<div className="m-2">{playlist.description}</div>
					</CardContent>
				</Card>
			</article>
		</Link>
	);
};

export default PlaylistPresetItem;
