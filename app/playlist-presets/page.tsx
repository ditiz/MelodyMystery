import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import SourceToggle from "@/components/custom/source-toggle";
import { Button } from "@/components/ui/button";
import PresetBrowser from "@/features/playlist-presets/preset-browser";

export default function PlaylistPresets() {
	return (
		<div className="gutter pt-6 pb-20 lg:pt-10">
			<div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-5 lg:mb-8">
				<div className="flex items-center gap-3">
					<Button asChild variant="secondary" size="icon">
						<Link href="/" aria-label="Back to home">
							<ArrowLeft />
						</Link>
					</Button>
					<h1 className="headline text-4xl lg:text-6xl">All playlists</h1>
				</div>
				<SourceToggle />
			</div>
			<PresetBrowser />
		</div>
	);
}
