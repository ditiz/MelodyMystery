"use client";

import { useAtom, useAtomValue } from "jotai";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { type MusicSource, SOURCE_LABELS } from "@/lib/music-source";
import { PLAYLIST_PRESETS, presetsFor } from "@/lib/playlist-presets";
import {
	decadeLabel,
	decadesIn,
	isIn,
	STYLES,
	type Style,
} from "@/lib/playlist-styles";
import { createPresetSearch } from "@/lib/preset-search";
import { battleKindAtom } from "@/state/game-mode";
import { musicSourceAtom } from "@/state/music-source";
import {
	NO_FILTERS,
	type PresetFilters,
	presetFiltersAtom,
} from "@/state/preset-filters";
import FilterChips from "./filter-chips";
import PresetSearchInput from "./preset-search-input";
import PresetWall from "./preset-wall";

const ALL_STYLES = Object.keys(STYLES) as Style[];

// The same for both sources, so that chips stay in place
const ALL_DECADES = [
	...new Set(
		Object.values(PLAYLIST_PRESETS)
			.flat()
			.flatMap(({ name, description }) => decadesIn(`${name} ${description}`)),
	),
].sort((a, b) => a - b);

/** Who plays in each preset. Too big to make the page wait for it. */
function usePlaylistArtists() {
	const [artists, setArtists] = useState<Record<string, string[]>>();

	useEffect(() => {
		import("@/data/playlist-artists.json").then(
			(file) => setArtists(file.default),
			// The search still works, with everything but artists
			() => {},
		);
	}, []);

	return artists;
}

const PresetBrowser = () => {
	const [source, setSource] = useAtom(musicSourceAtom);
	const [filters, setFilters] = useAtom(presetFiltersAtom);
	const change = (changed: Partial<PresetFilters>) =>
		setFilters({ ...filters, ...changed });

	const battle = useAtomValue(battleKindAtom);
	const artists = usePlaylistArtists();
	const search = useMemo(
		() => createPresetSearch(presetsFor(source, battle), artists),
		[source, battle, artists],
	);

	// The wall is long to draw, typing comes first
	const { query, style, decade } = useDeferredValue(filters);
	const matching = useMemo(() => search(query), [search, query]);
	const found = useMemo(
		() => matching.filter(({ preset }) => isIn(preset, style, decade)),
		[matching, style, decade],
	);
	const isEmpty = (style: Style | null, decade: number | null) =>
		!matching.some(({ preset }) => isIn(preset, style, decade));

	const isFiltering = Boolean(filters.query || filters.style || filters.decade);

	return (
		<>
			<div className="mb-5 flex flex-col gap-1 lg:mb-6 lg:gap-2">
				<div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:gap-6">
					<PresetSearchInput
						value={filters.query}
						onChange={(query) => change({ query })}
					/>
					<FilterChips
						label="Decade"
						value={filters.decade ? String(filters.decade) : null}
						onChange={(year) => change({ decade: year ? Number(year) : null })}
						options={ALL_DECADES.map((year) => ({
							value: String(year),
							label: decadeLabel(year),
							isEmpty: isEmpty(style, year),
						}))}
					/>
				</div>
				<FilterChips
					label="Style"
					value={filters.style}
					onChange={(style) => change({ style: style as Style | null })}
					options={ALL_STYLES.map((value) => ({
						value,
						label: STYLES[value].label,
						isEmpty: isEmpty(value, decade),
					}))}
				/>
				<div className="flex h-11 items-center gap-2">
					<p aria-live="polite" className="text-muted-foreground">
						{found.length} {found.length === 1 ? "playlist" : "playlists"}
						{battle ? ` for a battle between ${battle}` : null}
					</p>
					{isFiltering ? (
						<Button variant="ghost" onClick={() => setFilters(NO_FILTERS)}>
							Clear all
						</Button>
					) : null}
				</div>
			</div>

			{found.length ? (
				<PresetWall source={source} found={found} />
			) : (
				<NothingFound
					source={source}
					filters={{ query, style, decade }}
					artists={artists}
					onChangeSource={setSource}
				/>
			)}
		</>
	);
};

interface NothingFoundProps {
	source: MusicSource;
	filters: PresetFilters;
	artists?: Record<string, string[]>;
	onChangeSource: (source: MusicSource) => void;
}

/** Not all playlists exist on both sources, so the other one may have it. */
const NothingFound = ({
	source,
	filters: { query, style, decade },
	artists,
	onChangeSource,
}: NothingFoundProps) => {
	const other = source === "deezer" ? "youtube" : "deezer";
	const battle = useAtomValue(battleKindAtom);
	const nbOnOther = useMemo(
		() =>
			createPresetSearch(
				presetsFor(other, battle),
				artists,
			)(query).filter(({ preset }) => isIn(preset, style, decade)).length,
		[other, battle, artists, query, style, decade],
	);

	return (
		<div className="flex flex-col items-start gap-5 py-6">
			<p className="headline text-3xl lg:text-4xl">
				Nothing like that on {SOURCE_LABELS[source]}
			</p>
			{nbOnOther ? (
				<Button size="lg" onClick={() => onChangeSource(other)}>
					See {nbOnOther} on {SOURCE_LABELS[other]}
				</Button>
			) : (
				<p className="text-lg text-muted-foreground">
					Try another word, or play your own playlist from the home page.
				</p>
			)}
		</div>
	);
};

export default PresetBrowser;
