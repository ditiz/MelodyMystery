"use client";

import { useAtom, useAtomValue } from "jotai";
import { X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import SourceToggle from "@/components/custom/source-toggle";
import { Button } from "@/components/ui/button";
import ErrorMessages from "@/features/playlist-selection/errors-message";
import GameModeToggle from "@/features/playlist-selection/game-mode-toggle";
import OwnPlaylist, {
	OWN_PLAYLIST_FORM,
} from "@/features/playlist-selection/own-playlist";
import PlaylistLinkHelp from "@/features/playlist-selection/playlist-link-help";
import {
	type MusicSource,
	type PlaylistRef,
	SOURCE_LABELS,
} from "@/lib/music-source";
import { readTyped } from "@/lib/playlist-link";
import { PLAYLIST_PRESETS, presetsFor } from "@/lib/playlist-presets";
import {
	decadeLabel,
	decadesIn,
	isIn,
	STYLES,
	type Style,
} from "@/lib/playlist-styles";
import {
	filterBy,
	NO_FILTERS,
	type PresetFilters,
	searchFor,
} from "@/lib/preset-filters";
import { createPresetSearch } from "@/lib/preset-search";
import { battleKindAtom } from "@/state/game-mode";
import { musicSourceAtom } from "@/state/music-source";
import { presetFiltersAtom } from "@/state/preset-filters";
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

interface PresetBrowserProps {
	/** For a blind test, instead of opening it. Must stay the same function. */
	onChoose?: (playlist: PlaylistRef & { name: string }) => void;
}

const PresetBrowser = ({ onChoose }: PresetBrowserProps) => {
	const [source, setSource] = useAtom(musicSourceAtom);
	const [filters, setFilters] = useAtom(presetFiltersAtom);
	const { style, decade } = filters;
	const filter = (changed: Parameters<typeof filterBy>[1]) =>
		setFilters(filterBy(filters, changed));

	const battle = useAtomValue(battleKindAtom);
	const artists = usePlaylistArtists();
	const presets = useMemo(() => presetsFor(source, battle), [source, battle]);
	const search = useMemo(
		() => createPresetSearch(presets, artists),
		[presets, artists],
	);

	// The wall is long to draw, typing comes first
	const shown = useDeferredValue(filters);
	const typed = useMemo(() => readTyped(shown.query), [shown.query]);
	const found = useMemo(
		() =>
			search(shown.query).filter(({ preset }) =>
				isIn(preset, shown.style, shown.decade),
			),
		[search, shown],
	);
	const isEmpty = (style: Style | null, decade: number | null) =>
		!presets.some((preset) => isIn(preset, style, decade));

	// The chosen chip may be out of sight, on a phone back from a game
	const chipsRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		chipsRef.current
			?.querySelector("[data-state=on]")
			?.scrollIntoView({ block: "nearest", inline: "center" });
	}, []);

	return (
		<>
			{/* On a phone, the source goes down next to the count */}
			<div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2.5 lg:mb-3 lg:gap-y-2">
				{onChoose ? null : <GameModeToggle />}
				<div className="min-w-0 grow basis-72">
					<PresetSearchInput
						value={filters.query}
						onChange={(query) => setFilters(searchFor(query))}
						form={typed.is === "search" ? undefined : OWN_PLAYLIST_FORM}
						help={<PlaylistLinkHelp source={source} />}
					/>
				</div>
				<div className="max-lg:order-1">
					<SourceToggle />
				</div>
				<div className="min-w-0 basis-full">
					<div
						ref={chipsRef}
						className="no-scrollbar flex gap-2 overflow-x-auto py-1 max-lg:bleed lg:flex-wrap lg:overflow-visible"
					>
						<FilterChips
							label="Style"
							value={style}
							onChange={(style) => filter({ style: style as Style | null })}
							options={ALL_STYLES.map((value) => ({
								value,
								label: STYLES[value].label,
								isEmpty: isEmpty(value, decade),
							}))}
						/>
						<FilterChips
							label="Decade"
							value={decade ? String(decade) : null}
							onChange={(year) =>
								filter({ decade: year ? Number(year) : null })
							}
							options={ALL_DECADES.map((year) => ({
								value: String(year),
								label: decadeLabel(year),
								isEmpty: isEmpty(style, year),
							}))}
						/>
					</div>
				</div>
				<div className="flex items-center max-lg:order-1 max-lg:ml-auto lg:h-9 lg:basis-full">
					<p
						aria-live="polite"
						className="whitespace-nowrap text-muted-foreground"
					>
						{typed.is === "search"
							? `${found.length} ${found.length === 1 ? "playlist" : "playlists"}`
							: null}
					</p>
					{style || decade ? (
						<Button
							variant="ghost"
							size="icon"
							className="max-lg:-mr-3 lg:size-9"
							aria-label="Clear the filters"
							onClick={() => setFilters(NO_FILTERS)}
						>
							<X />
						</Button>
					) : null}
				</div>
			</div>

			<div className="flex flex-col gap-4">
				<ErrorMessages />
				{typed.is !== "search" ? (
					<OwnPlaylist
						typed={typed}
						onPlayed={() => setFilters(NO_FILTERS)}
						onChoose={onChoose}
					/>
				) : found.length ? (
					<PresetWall source={source} found={found} onChoose={onChoose} />
				) : (
					<NothingFound
						source={source}
						filters={shown}
						artists={artists}
						onChangeSource={setSource}
						onClear={() => setFilters(NO_FILTERS)}
					/>
				)}
			</div>
		</>
	);
};

interface NothingFoundProps {
	source: MusicSource;
	filters: PresetFilters;
	artists?: Record<string, string[]>;
	onChangeSource: (source: MusicSource) => void;
	onClear: () => void;
}

/** Not all playlists exist on both sources, so the other one may have it. */
const NothingFound = ({
	source,
	filters: { query, style, decade },
	artists,
	onChangeSource,
	onClear,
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
			{nbOnOther ? null : (
				<p className="text-lg text-muted-foreground">
					Try another word, or paste the link of your own playlist.
				</p>
			)}
			<div className="flex flex-wrap gap-3">
				{nbOnOther ? (
					<Button size="lg" onClick={() => onChangeSource(other)}>
						See {nbOnOther} on {SOURCE_LABELS[other]}
					</Button>
				) : null}
				<Button size="lg" variant="secondary" onClick={onClear}>
					See all playlists
				</Button>
			</div>
		</div>
	);
};

export default PresetBrowser;
