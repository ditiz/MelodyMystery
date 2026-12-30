import type { Style } from "./playlist-styles";

export interface PresetFilters {
	query: string;
	style: Style | null;
	/** By its first year. */
	decade: number | null;
}

export const NO_FILTERS: PresetFilters = {
	query: "",
	style: null,
	decade: null,
};

// Either a search or filters, never both: together they often find nothing, and
// a filter out of sight does not explain why

export const searchFor = (query: string): PresetFilters => ({
	...NO_FILTERS,
	query,
});

export const filterBy = (
	filters: PresetFilters,
	changed: Partial<Pick<PresetFilters, "style" | "decade">>,
): PresetFilters => ({ ...filters, ...changed, query: "" });
