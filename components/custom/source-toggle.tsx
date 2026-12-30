"use client";

import { useAtom } from "jotai";
import { type MusicSource, SOURCE_LABELS } from "@/lib/music-source";
import { musicSourceAtom } from "@/state/music-source";
import OptionToggle from "./option-toggle";

const SOURCES = Object.entries(SOURCE_LABELS) as [MusicSource, string][];

const SourceToggle = () => {
	const [source, setSource] = useAtom(musicSourceAtom);

	return (
		<OptionToggle
			label="Music source"
			options={SOURCES}
			value={source}
			onChange={setSource}
		/>
	);
};

export default SourceToggle;
