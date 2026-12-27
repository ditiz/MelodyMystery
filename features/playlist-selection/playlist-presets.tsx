import { useAtomValue } from "jotai";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import ListItem from "@/components/custom/list-item";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { playlistPath } from "@/lib/music-source";
import { addToHistory } from "@/lib/playlist-history";
import { PLAYLIST_PRESETS } from "@/lib/playlist-presets";
import { musicSourceAtom } from "@/state/music-source";

const PlaylistPresets = () => {
	const source = useAtomValue(musicSourceAtom);
	const playlistPresets = PLAYLIST_PRESETS[source].slice(0, 4);

	return (
		<Card className="dark:bg-slate-900 bg-white">
			<CardHeader>
				<h2 className="text-2xl font-bold pb-2">Playlist Presets</h2>
			</CardHeader>

			<CardContent className="flex flex-col gap-6">
				<ul className="grid grid-cols-2 gap-4">
					{playlistPresets.map(({ id, name }) => (
						<ListItem key={id}>
							<Link
								href={playlistPath({ source, id })}
								className="w-10/12 break-words"
								onClick={() => addToHistory({ source, id, name })}
							>
								{name}
							</Link>
						</ListItem>
					))}
				</ul>

				<Button
					asChild
					className="w-full flex gap-2 dark:hover:bg-slate-600 hover:bg-slate-200"
					variant={"secondary"}
				>
					<Link href="/playlist-presets">
						Explore more <ArrowRight className="size-4" />
					</Link>
				</Button>
			</CardContent>
		</Card>
	);
};

export default PlaylistPresets;
