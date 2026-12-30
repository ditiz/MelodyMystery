"use client";

import { useAtomValue, useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import Loader from "@/components/ui/Loader";
import { gamePath, type PlaylistRef, SOURCE_LABELS } from "@/lib/music-source";
import { addToHistory } from "@/lib/playlist-history";
import { isDeezerShareLink, parsePlaylistLink } from "@/lib/playlist-link";
import { battleKindAtom } from "@/state/game-mode";
import { errorsAtom } from "@/state/music-quizz";
import { musicSourceAtom } from "@/state/music-source";
import ErrorMessages from "./errors-message";
import PlaylistLinkHelp from "./playlist-link-help";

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
	const battle = useAtomValue(battleKindAtom);
	const setErrors = useSetAtom(errorsAtom);

	const [playlistUrl, setPlaylistUrl] = useState("");
	const [playlistName, setPlaylistName] = useState("");
	const [isOpening, setIsOpening] = useState(false);

	const router = useRouter();

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setIsOpening(true);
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
			setIsOpening(false);
			return;
		}

		addToHistory({
			...playlist,
			name: playlistName.trim() || "Custom Playlist",
		});
		router.push(gamePath(playlist, battle));
	};

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-4">
			<div>
				<div className="mb-2 flex items-baseline justify-between gap-4">
					<label htmlFor="playlist-id" className="font-semibold">
						Play your own playlist
					</label>
					<PlaylistLinkHelp source={source} />
				</div>
				<div className="flex h-16 items-center rounded-full border-3 border-input bg-card pr-1.5 pl-6 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-offset-3">
					<input
						id="playlist-id"
						required
						autoComplete="off"
						placeholder={`${SOURCE_LABELS[source]} playlist link`}
						className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground"
						value={playlistUrl}
						onChange={(e) => setPlaylistUrl(e.target.value)}
					/>
					<Button
						type="submit"
						variant="highlight"
						className="h-12 min-w-24 px-6 text-lg"
						disabled={isOpening}
					>
						{isOpening ? <Loader /> : "Play"}
					</Button>
				</div>
			</div>

			{/* Only useful once there is something to name */}
			{playlistUrl ? (
				<label className="fade-in slide-in-from-top-2 flex animate-in items-center gap-4 text-sm">
					<span className="shrink-0 font-semibold">
						Name it{" "}
						<span className="font-normal text-muted-foreground">
							(optional)
						</span>
					</span>
					<input
						autoComplete="off"
						className="h-11 min-w-0 flex-1 rounded-full bg-secondary px-5 text-base"
						value={playlistName}
						onChange={(e) => setPlaylistName(e.target.value)}
					/>
				</label>
			) : null}

			<ErrorMessages />
		</form>
	);
};

export default PlaylistInput;
