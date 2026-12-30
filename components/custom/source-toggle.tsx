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
			className="flex h-11 rounded-full bg-secondary p-1"
		>
			{SOURCES.map(([value, label]) => (
				<ToggleGroup.Item
					key={value}
					value={value}
					className="rounded-full px-4 font-semibold text-muted-foreground transition-colors hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
				>
					{label}
				</ToggleGroup.Item>
			))}
		</ToggleGroup.Root>
	);
};

export default SourceToggle;
