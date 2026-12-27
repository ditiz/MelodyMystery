"use client";

import ErrorMessages from "@/features/playlist-selection/errors-message";
import NbRoundInput from "@/features/playlist-selection/nb-round-input";
import PlaylistHistory from "@/features/playlist-selection/playlist-history";
import PlaylistInput from "@/features/playlist-selection/playlist-input";
import PlaylistPresets from "@/features/playlist-selection/playlist-presets";
import SourceSetting from "@/features/playlist-selection/source-setting";

export default function Home() {
	return (
		<article
			className="
				grid md:grid-cols-2 
				p-4 md:p-24 gap-8
				h-full
				justify-items-center
			"
		>
			<div className="flex flex-col gap-8 md:justify-self-end w-full md:max-w-xl">
				<ErrorMessages />
				<SourceSetting />
				<NbRoundInput />
				<PlaylistInput />
			</div>

			<div className="flex flex-col gap-8 md:justify-self-start w-full md:max-w-xl">
				<PlaylistPresets />
				<PlaylistHistory />
			</div>
		</article>
	);
}
