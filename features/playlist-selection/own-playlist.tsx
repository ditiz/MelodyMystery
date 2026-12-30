"use client";

import { useAtomValue, useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import Loader from "@/components/ui/Loader";
import { gamePath, type PlaylistRef, SOURCE_LABELS } from "@/lib/music-source";
import { addToHistory } from "@/lib/playlist-history";
import type { Typed } from "@/lib/playlist-link";
import { battleKindAtom } from "@/state/game-mode";
import { errorsAtom } from "@/state/music-quizz";

/** For the search field: Enter plays the link it holds. */
export const OWN_PLAYLIST_FORM = "own-playlist";

/** Share links hide the playlist behind a redirect only the server can read. */
async function openShareLink(link: string): Promise<PlaylistRef | null> {
	const response = await fetch(
		`/api/deezer/share-link?link=${encodeURIComponent(link)}`,
	).catch(() => null);
	if (!response?.ok) return null;

	const { id }: { id: string } = await response.json();
	return { source: "deezer", id };
}

interface OwnPlaylistProps {
	typed: Exclude<Typed, { is: "search" }>;
	/** Called once the page is left for the game. */
	onPlayed: () => void;
	/** Instead of opening the game. */
	onChoose?: (playlist: PlaylistRef & { name: string }) => void;
}

/** In place of the presets, when a link was pasted in the search field. */
const OwnPlaylist = ({ typed, onPlayed, onChoose }: OwnPlaylistProps) => {
	const battle = useAtomValue(battleKindAtom);
	const setErrors = useSetAtom(errorsAtom);
	const [name, setName] = useState("");
	const [isOpening, setIsOpening] = useState(false);
	const router = useRouter();

	// Not before leaving: the presets would show up for an instant
	const isPlayedRef = useRef(false);
	const onPlayedRef = useRef(onPlayed);
	/** Opening a share link takes a moment: a game may have started since. */
	const isLeftRef = useRef(false);
	useEffect(() => {
		isLeftRef.current = false;
		return () => {
			isLeftRef.current = true;
			if (isPlayedRef.current) onPlayedRef.current();
		};
	}, []);

	if (typed.is === "other link") {
		return (
			<p className="max-w-[48ch] bg-card p-5 text-lg">
				This link does not open a playlist. Copy the one of a public YouTube or
				Deezer playlist.
			</p>
		);
	}

	const source =
		typed.is === "playlist" ? typed.playlist.source : ("deezer" as const);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (isOpening) return;
		setIsOpening(true);
		setErrors([]);

		const playlist =
			typed.is === "playlist"
				? typed.playlist
				: await openShareLink(typed.link);
		if (isLeftRef.current) return;
		if (!playlist) {
			setErrors([
				{
					type: "destructive",
					message: "This link does not open a Deezer playlist",
				},
			]);
			setIsOpening(false);
			return;
		}

		const named = { ...playlist, name: name.trim() || "Custom Playlist" };
		addToHistory(named);
		isPlayedRef.current = true;
		if (onChoose) onChoose(named);
		else router.push(gamePath(playlist, battle));
	};

	return (
		<form
			id={OWN_PLAYLIST_FORM}
			onSubmit={handleSubmit}
			className="flex flex-wrap items-end gap-x-6 gap-y-4 bg-card p-5"
		>
			<label className="flex min-w-0 flex-1 basis-64 flex-col gap-3">
				<span>
					<strong className="block text-lg">
						Your {SOURCE_LABELS[source]} playlist
					</strong>
					<span className="text-muted-foreground">
						Name it to find it again (optional)
					</span>
				</span>
				<input
					autoComplete="off"
					className="h-12 min-w-0 rounded-full bg-secondary px-5 text-base"
					value={name}
					onChange={(e) => setName(e.target.value)}
				/>
			</label>
			<Button
				type="submit"
				variant="highlight"
				className="h-12 min-w-28 text-lg max-sm:flex-1"
				disabled={isOpening}
			>
				{isOpening ? <Loader /> : onChoose ? "Choose" : "Play"}
			</Button>
		</form>
	);
};

export default OwnPlaylist;
