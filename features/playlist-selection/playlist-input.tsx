"use client";

import { useAtomValue, useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	type PlaylistRef,
	playlistPath,
	SOURCE_LABELS,
} from "@/lib/music-source";
import { addToHistory } from "@/lib/playlist-history";
import { isDeezerShareLink, parsePlaylistLink } from "@/lib/playlist-link";
import { errorsAtom } from "@/state/music-quizz";
import { musicSourceAtom } from "@/state/music-source";
import LabelInputPlaylistId from "./label-input-playlist-id";

/** Share links hide the playlist behind a redirect only the server can read. */
async function openShareLink(link: string): Promise<PlaylistRef | null> {
	const response = await fetch(
		`/api/deezer/share-link?link=${encodeURIComponent(link.trim())}`,
	).catch(() => null);
	if (!response?.ok) return null;

	const { id }: { id: string } = await response.json();
	return { source: "deezer", id };
}

const PlaylistInput = () => {
	const source = useAtomValue(musicSourceAtom);
	const setErrors = useSetAtom(errorsAtom);

	const [playlistUrl, setPlaylistUrl] = useState("");
	const [playlistName, setPlaylistName] = useState("");

	const router = useRouter();

	const handleStart = async () => {
		const playlist = isDeezerShareLink(playlistUrl)
			? await openShareLink(playlistUrl)
			: parsePlaylistLink(playlistUrl, source);

		if (!playlist) {
			setErrors([
				{
					type: "destructive",
					message: `This is not a ${SOURCE_LABELS[source]} playlist link or id`,
				},
			]);
			return;
		}

		addToHistory({
			...playlist,
			name: playlistName.trim() || "Custom Playlist",
		});
		router.push(playlistPath(playlist));
	};

	return (
		<article className={"grid"}>
			<Card className="grid gap-2 dark:bg-slate-900 bg-white">
				<CardHeader>
					<h2 className="text-2xl font-bold pb-2">Custom Playlist</h2>
				</CardHeader>
				<CardContent className="grid gap-4">
					<section>
						<LabelInputPlaylistId source={source} />
						<Input
							id="playlist-id"
							onChange={(e) => setPlaylistUrl(e.target.value)}
						/>
					</section>
					<section>
						<label
							className="flex mb-2 gap-2 align-center"
							htmlFor="playlist-name"
						>
							Playlist name <small>(optional)</small>
						</label>
						<Input
							id="playlist-name"
							onChange={(e) => setPlaylistName(e.target.value)}
						/>
					</section>
				</CardContent>
				<CardFooter className="mt-2">
					<Button className="w-full" onClick={handleStart}>
						Start the game
					</Button>
				</CardFooter>
			</Card>
		</article>
	);
};

export default PlaylistInput;
