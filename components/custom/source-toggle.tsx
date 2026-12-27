"use client";

import { useAtom } from "jotai";
import { ToggleGroup } from "radix-ui";
import { type MusicSource, SOURCE_LABELS } from "@/lib/music-source";
import { musicSourceAtom } from "@/state/music-source";

const SOURCES = Object.entries(SOURCE_LABELS) as [MusicSource, string][];

const SourceToggle = () => {
	const [source, setSource] = useAtom(musicSourceAtom);

	return (
		<ToggleGroup.Root
			type="single"
			aria-label="Music source"
			value={source}
			// Clicking the selected one would otherwise unselect it
			onValueChange={(value) => value && setSource(value as MusicSource)}
			className="grid grid-cols-2 gap-1 rounded-md bg-secondary p-1"
		>
			{SOURCES.map(([value, label]) => (
				<ToggleGroup.Item
					key={value}
					value={value}
					className="rounded-sm px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-xs"
				>
					{label}
				</ToggleGroup.Item>
			))}
		</ToggleGroup.Root>
	);
};

export default SourceToggle;
