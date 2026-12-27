"use client";

import { useSetAtom } from "jotai";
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
import { addToHistory } from "@/lib/playlist-history";
import { parsePlaylistId } from "@/lib/youtube-url";
import { errorsAtom } from "@/state/music-quizz";
import LabelInputPlaylistId from "./label-input-playlist-id";

const PlaylistInput = () => {
	const setErrors = useSetAtom(errorsAtom);

	const [playlistUrl, setPlaylistUrl] = useState("");
	const [playlistName, setPlaylistName] = useState("");

	const router = useRouter();

	const handleStart = () => {
		const id = parsePlaylistId(playlistUrl);

		if (!id) {
			setErrors([
				{
					type: "destructive",
					message: "You have to give a YouTube playlist link or identifier",
				},
			]);
			return;
		}

		addToHistory({ id, name: playlistName.trim() || "Custom Playlist" });
		router.push(`/quizz/${id}`);
	};

	return (
		<article className={"grid"}>
			<Card className="grid gap-2 dark:bg-slate-900 bg-white">
				<CardHeader>
					<h2 className="text-2xl font-bold pb-2">Custom Playlist</h2>
				</CardHeader>
				<CardContent className="grid gap-4">
					<section>
						<LabelInputPlaylistId />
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
