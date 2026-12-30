import GameSettings from "@/features/playlist-selection/game-settings";
import Pitch from "@/features/playlist-selection/pitch";
import PlaylistHistory from "@/features/playlist-selection/playlist-history";
import PlaylistInput from "@/features/playlist-selection/playlist-input";
import PlaylistPresets from "@/features/playlist-selection/playlist-presets";
import Title from "@/features/playlist-selection/title";

export default function Home() {
	return (
		<div className="gutter flex flex-col gap-12 pb-20 lg:gap-16">
			<div>
				<Title />
				<section className="grid grid-cols-1 gap-7 border-foreground border-t-4 pt-6 lg:grid-cols-2 lg:gap-16 lg:pt-8">
					<Pitch />
					<div className="flex flex-col gap-6">
						<GameSettings />
						<PlaylistInput />
					</div>
				</section>
			</div>
			<PlaylistPresets />
			<PlaylistHistory />
		</div>
	);
}
