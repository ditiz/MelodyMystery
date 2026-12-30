import PresetBrowser from "@/features/playlist-presets/preset-browser";

export default function Home() {
	return (
		<div className="gutter pt-1 pb-20">
			<h1 className="sr-only">Melody Mystery</h1>
			<PresetBrowser />
		</div>
	);
}
