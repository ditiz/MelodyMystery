import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import SourceToggle from "@/components/custom/source-toggle";
import PlaylistPresetList from "@/features/playlist-presets/playlist-preset-list";

export default function PlaylistPresets() {
	return (
		<article className="mx-4 md:mx-24 grid gap-6">
			<section className="flex flex-wrap gap-4 items-center justify-between">
				<div className="flex gap-2 items-center">
					<Link href="/" className="flex gap-2" aria-label="Back to home">
						<ArrowLeft className="size-6 mb-2" />
					</Link>
					<h2 className="text-2xl font-bold pb-2">Playlist Presets</h2>
				</div>
				<SourceToggle />
			</section>
			<PlaylistPresetList />
		</article>
	);
}
